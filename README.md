# Collection Manager

Catalogue and browse a personal collection: categories, custom attributes, items with images, filters, import/export. Sign-in is required; the first time, the app asks you to create the administrator account.

Several people can use one installation: the administrator creates accounts from the **Users** page, and every user has their own private categories, attributes and items. Upgrading from a single-user version needs no manual step: on the first start the database is migrated and all existing data becomes the administrator's (back up first).

## Run it with Docker

Requirements: Docker with Compose v2 (Docker Desktop on Windows).

1. Copy `.env.example` to `.env` and set the two passwords.
2. Start it:

   ```
   docker compose up -d --build
   ```

Then open <http://localhost:8080> (port: `APP_PORT` in `.env`).

- Stop: `docker compose down`. Data lives in two volumes, `collection-manager_db-data` and `collection-manager_uploads`: they survive stopping and updates, but `docker compose down -v` deletes them.
- Logs: `docker compose logs -f app`.
- Update: `git pull`, then `docker compose up -d --build` (back up first, see below).

### Passwords

MySQL stores the passwords in its data volume the first time it starts, so editing `.env` later does not change them and the app can no longer connect. Keep `.env` safe. To change the passwords, change them in MySQL first, then in `.env`:

```
docker compose exec db mysql -uroot -p<root password> -e "ALTER USER 'collection'@'%' IDENTIFIED BY '<new password>'; ALTER USER 'root'@'localhost' IDENTIFIED BY '<new root password>'; ALTER USER 'root'@'%' IDENTIFIED BY '<new root password>'"
docker compose up -d
```

### Backup and restore

Replace `<root password>` with `DB_ROOT_PASSWORD` from `.env` and `<folder>` with a new empty folder that you create, such as `backups/2026-01-01` (git-ignored).

```
docker compose exec db mysqldump -uroot -p<root password> --single-transaction --result-file=/tmp/database.sql collection_manager
docker compose cp db:/tmp/database.sql <folder>/database.sql
docker compose cp app:/app/apps/backend/uploads <folder>/uploads
```

To restore it, on the same or a new machine (with the stack already started). It adds the backup's images; it does not delete newer ones:

```
docker compose stop app
docker compose cp <folder>/database.sql db:/tmp/database.sql
docker compose exec db mysql -uroot -p<root password> -e "source /tmp/database.sql" collection_manager
docker compose cp <folder>/uploads/. app:/app/apps/backend/uploads
docker compose start app
```

## Run it without Docker

Requirements: Node.js 24 and MySQL 8 (or MariaDB).

```
npm ci
npm run build
```

Copy `apps/backend/.env.example` to `apps/backend/.env` and set `DB_USER`, `DB_PASSWORD` and `DB_NAME`. On start the app creates the database and its tables if the MySQL user is allowed to create databases; otherwise create an empty database first.

```
npm start
```

Then open <http://localhost:3000>.

- Update: `git pull`, `npm ci`, `npm run build` and restart (back up first; migrations run on start).
- Data is the MySQL database plus the `apps/backend/uploads/` folder. Back up the database first (`mysqldump --single-transaction`), then the folder. To restore, load the dump with `mysql` and copy the folder back.

## Network access

The app is meant for a trusted local network. Don't expose it to the internet without HTTPS in front of it, and set `COOKIE_SECURE` and `TRUST_PROXY` as described in `.env.example`.

## Develop

```
npm install
npm run build:shared
npm run dev -w apps/backend    # http://localhost:3000
npm run dev -w apps/frontend   # http://localhost:5173
```

Create `apps/backend/.env` (see "Run it without Docker"). Vite proxies `/api` and `/uploads` to the backend.
