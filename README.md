# Collection Manager

Catalogue and browse a personal collection: categories, custom attributes, items with images, filters, import/export. Sign-in is required; the first time, the app asks you to create the administrator account.

## Run it with Docker

Requirements: Docker Desktop on Windows, or Docker Engine with a recent Compose v2 plugin on Linux (the scripts use `docker compose up --wait`).

| | Windows | Linux |
|---|---|---|
| Menu | double-click `app.bat` | `./app.sh` |
| Start | `app.bat start` | `./app.sh start` |

Then open the address the script prints (<http://localhost:8080> by default).

Commands (same on both): `start`, `stop`, `update`, `backup`, `restore <folder>`, `logs`.

- The first start creates `.env` with random database passwords. Keep it: the database volume is tied to them.
- Data lives in two Docker volumes (`db-data`, `uploads`) and survives `stop` and updates.
- `backup` writes `backups/<date>/database.sql` and `uploads.tar`. Copy that folder somewhere safe. `restore backups/<date>` brings it back, on the same or a new machine.
- `update` backs up, runs `git pull` and rebuilds.
- The app listens on port 8080. To change it, add `APP_PORT=<port>` to `.env` and run `start` again.

## Run it without Docker

Requirements: Node.js 24 and MySQL 8 (or a compatible MariaDB).

```
npm ci
npm run build
```

Copy `apps/backend/.env.example` to `apps/backend/.env` and set `DB_USER`, `DB_PASSWORD` and `DB_NAME`. On start the app creates the database and its tables if the MySQL user is allowed to create databases; otherwise create an empty database first.

```
npm start
```

Then open <http://localhost:3000> (`PORT` in `.env`).

- To update: `git pull`, `npm ci`, `npm run build` and restart. Migrations run on every start.
- Data is the MySQL database plus the `apps/backend/uploads/` folder. Back up both, database first: `mysqldump --single-transaction -u <DB_USER> -p <DB_NAME> > database.sql`, then copy the folder. To restore, load the dump with `mysql -u <DB_USER> -p <DB_NAME> < database.sql` and copy the folder back.
- To keep it running after a reboot, use a service manager: systemd on Linux, Task Scheduler or NSSM on Windows.

## Network access

The app is meant for a trusted local network. Don't expose it to the internet without HTTPS in front of it (set `COOKIE_SECURE=true` and, behind one reverse proxy, `TRUST_PROXY=1`).

## Develop

```
npm install
npm run build:shared
npm run dev -w apps/backend    # http://localhost:3000
npm run dev -w apps/frontend   # http://localhost:5173
```

Create `apps/backend/.env` (see "Run it without Docker"). Vite proxies `/api` and `/uploads` to the backend.
