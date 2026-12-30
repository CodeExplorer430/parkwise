# Local Development Environments Guide

ParkWise works out of the box across containerized and native PHP stacks with **zero source code edits**.

[`backend/config/db.php`](../../backend/config/db.php) resolves database settings in deterministic priority order:
1. `PARKWISE_DB_DSN` (isolated test suites)
2. Process env vars (`DB_HOST`, `DB_PORT`, `DB_NAME`/`DB_DATABASE`, `DB_USER`/`DB_USERNAME`, `DB_PASS`/`DB_PASSWORD`)
3. Root `.env` file (zero-dependency built-in parser)
4. Automatic DDEV detection (`IS_DDEV_PROJECT=true` → `db`/`db`/`db`/`db`)
5. Optional gitignored `backend/config/db.local.php`
6. Standard XAMPP / WAMP / Laragon / Herd defaults (`127.0.0.1:3306`, `parkwise_bcp`, `root`, empty password)

---

## 1. Docker Compose (Recommended — Zero Host MySQL Setup)
Run the full stack (**MariaDB 11.4** + **PHP 8.3 Apache** + **React/Caddy SPA**):
```bash
docker compose up --build
```
- Web app: `http://127.0.0.1:8480` (proxies `/api/*` to PHP backend automatically; overridable via `PARKWISE_WEB_PORT`)
- Direct API health check: `http://127.0.0.1:8481/api/health.php` (overridable via `PARKWISE_API_PORT`)
- Run isolated containerized MariaDB integration tests (ephemeral tmpfs, zero collision with host ports):
  ```bash
  npm run test:docker
  ```

## 2. DDEV
A ready-to-use [`.ddev/config.yaml`](../../.ddev/config.yaml) (`php: 8.3`, `mariadb: 11.4`, `docroot: backend`) is included:
```bash
ddev start
ddev import-db --file=database/schema.sql
```
Then run Vite locally with `VITE_BACKEND_URL=https://parkwise.ddev.site npm run dev` (CORS allows `*.ddev.site` automatically).

## 3. XAMPP Control Panel (Windows / Linux / macOS)
1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Import `database/schema.sql` in phpMyAdmin (`http://localhost/phpmyadmin`).
3. Symlink or copy `parkwise/` into `htdocs/parkwise`, or run `npm run dev:api`.
4. If using XAMPP Apache, copy `.env.example` → `.env` and set `VITE_BACKEND_URL=http://localhost/parkwise/backend`, then run `npm install && npm run dev`.

## 4. WAMP (WampServer on Windows)
1. Start WampServer (Apache + MySQL/MariaDB).
2. Import `database/schema.sql` via phpMyAdmin.
3. Point a WAMP VirtualHost (`parkwise.local`) to `parkwise/backend` (CORS allows `*.local` automatically).
4. Set `VITE_BACKEND_URL=http://parkwise.local` in `.env` and run `npm run dev`.

## 5. LAMP (Ubuntu 24.04 LTS / Debian / Fedora)
1. Import schema: `mysql -u root -p < database/schema.sql` (or use `mariadb`).
2. Copy `.env.example` → `.env` (or `backend/config/db.local.example.php` → `backend/config/db.local.php`) with your local DB user/password.
3. Either configure an Apache2 vhost pointing to `parkwise/backend` with `AllowOverride All`, or run the combined CLI launcher:
   ```bash
   bash scripts/dev.sh
   ```

## 6. Laragon (Windows)
1. Place `parkwise` inside `C:\laragon\www\parkwise` and start Laragon (Apache + MySQL/MariaDB).
2. Import `database/schema.sql` via HeidiSQL or phpMyAdmin.
3. Point Laragon's auto-vhost `parkwise.test` to `parkwise/backend` (or access `http://parkwise.test/backend`). CORS allows `*.test` automatically.
4. Set `VITE_BACKEND_URL=http://parkwise.test` in `.env` and run `npm run dev`.

## 7. Laravel Herd (macOS / Windows)
1. Park or link `parkwise/backend` in Herd (`herd link parkwise` inside `backend/`) so `http://parkwise.test` serves the PHP API.
2. Start your local MySQL/MariaDB service (via Herd Pro, DBngin, or `docker compose up -d db`) and import `database/schema.sql`.
3. Set `VITE_BACKEND_URL=http://parkwise.test` in `.env` and run `npm run dev`.

## 8. Laravel Sail
If you already run a Laravel Sail Docker network with a `mysql` or `mariadb` service:
1. Set `DB_HOST=mariadb` (or `mysql`), `DB_DATABASE=parkwise_bcp`, `DB_USERNAME=sail`, `DB_PASSWORD=password` in `.env`.
2. Import `database/schema.sql` into the Sail database container.
3. Serve `backend/` with `php -S 0.0.0.0:8000 -t backend backend/router.php` (or use ParkWise's native `docker-compose.yml` directly).
