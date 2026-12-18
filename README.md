# Collection Manager

Catalogue and browse a personal collection: categories, custom attributes, items with images, filters, import/export. Sign-in is required; the first time, the app asks you to create the administrator account.

## Run it with Docker

Requirements: Docker Desktop on Windows, or Docker Engine with a recent Compose v2 plugin on Linux (the scripts use `docker compose up --wait`).

On Windows, Docker Desktop needs hardware virtualization enabled in the BIOS/UEFI and the "Virtual Machine Platform" feature (the installer's "All-users installation" with WSL 2 enables it).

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

The app is meant for a trusted local network. Don't expose the port to the internet without HTTPS in front of it (set `COOKIE_SECURE=true` and, behind a proxy, `TRUST_PROXY=true`).

## Develop

```
npm install
npm run build:shared
npm run dev -w apps/backend    # http://localhost:3000
npm run dev -w apps/frontend   # http://localhost:5173
```

Copy `apps/backend/.env.example` to `apps/backend/.env` and fill in the database settings. Without Docker, `npm run build && npm start` serves everything on one port.
