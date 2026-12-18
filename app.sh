#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SELF="$PWD/$(basename "$0")"

die() {
  echo "ERROR: $*" >&2
  exit 1
}

check_docker() {
  command -v docker >/dev/null 2>&1 || die "Docker is not installed. Install it from https://docs.docker.com/engine/install/"
  docker compose version >/dev/null 2>&1 || die "Docker Compose is missing. Install the docker-compose-plugin package."
  docker info >/dev/null 2>&1 || die "Docker is installed but not running (or you need sudo)."
}

random() {
  head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n'
}

ensure_env() {
  [ -f .env ] && return
  {
    echo "DB_PASSWORD=$(random)"
    echo "DB_ROOT_PASSWORD=$(random)"
  } >.env
  echo "Created .env with random database passwords."
}

cmd_start() {
  ensure_env
  docker compose up -d --build --wait
  echo
  local port
  port="$(docker compose port app 3000 | head -n 1 | sed 's/.*://')"
  echo "Ready: open http://localhost:${port:-8080}"
  echo "The first time, the app asks you to create the administrator account."
}

cmd_stop() {
  docker compose down
  echo "Stopped. Your data is kept."
}

cmd_update() {
  [ -d .git ] || die "This folder is not a git clone, so it can't update itself."
  cmd_backup
  git pull --ff-only
  # The pull may rewrite this script: continue in the new version instead of reading the old one.
  exec "$SELF" start
}

cmd_backup() {
  ensure_env
  docker compose up -d --wait db
  local dir="backups/$(date +%Y%m%d-%H%M%S)"
  local tmp="$dir.partial"
  mkdir -p "$tmp"
  # Dump the database first: the uploads archive may then hold extra files, but the database never points to a missing one.
  if ! {
    docker compose exec -T db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines "$MYSQL_DATABASE"' >"$tmp/database.sql" &&
      docker compose run --rm --no-deps -T app tar -C /app/apps/backend/uploads -cf - . >"$tmp/uploads.tar" &&
      [ -s "$tmp/database.sql" ] && [ -s "$tmp/uploads.tar" ]
  }; then
    rm -rf "$tmp"
    die "The backup failed, nothing was saved."
  fi
  mv "$tmp" "$dir"
  echo "Backup saved in $dir"
}

cmd_restore() {
  local dir="${1:-}"
  [ -n "$dir" ] || die "Usage: ./app.sh restore backups/<folder>"
  [ -s "$dir/database.sql" ] && [ -s "$dir/uploads.tar" ] || die "$dir is not a backup folder."
  read -r -p "This REPLACES all current data with $dir. Type YES to continue: " answer
  [ "$answer" = "YES" ] || die "Cancelled."
  ensure_env
  docker compose stop app
  docker compose up -d --wait db
  docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' <"$dir/database.sql"
  docker compose run --rm --no-deps -T app sh -c 'find /app/apps/backend/uploads -mindepth 1 -delete && tar -C /app/apps/backend/uploads -xf -' <"$dir/uploads.tar"
  docker compose up -d --wait
  echo "Restored from $dir"
}

cmd_logs() {
  docker compose logs -f --tail=100 app
}

menu() {
  echo
  echo "Collection Manager"
  echo "  1) Start"
  echo "  2) Stop"
  echo "  3) Update"
  echo "  4) Back up data"
  echo "  5) Restore a backup"
  echo "  6) Show logs"
  echo "  0) Exit"
  read -r -p "Choose an option: " choice
  case "$choice" in
    1) cmd_start ;;
    2) cmd_stop ;;
    3) cmd_update ;;
    4) cmd_backup ;;
    5)
      ls backups 2>/dev/null || true
      read -r -p "Backup folder (e.g. backups/20260101-120000): " folder
      cmd_restore "$folder"
      ;;
    6) cmd_logs ;;
    *) exit 0 ;;
  esac
}

main() {
  check_docker
  case "${1:-menu}" in
    start | stop | update | backup | logs) "cmd_$1" ;;
    restore) cmd_restore "${2:-}" ;;
    menu) menu ;;
    *) die "Unknown command '$1'. Use: start, stop, update, backup, restore <folder>, logs" ;;
  esac
}

main "$@"
