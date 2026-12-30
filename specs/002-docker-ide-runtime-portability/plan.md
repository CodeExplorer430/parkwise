# Technical Plan — Spec 002: Dockerized Testing, Cross-IDE & Multi-Runtime Portability

- **Spec ID:** `002-docker-ide-runtime-portability`
- **Linked ADR:** `ADR-005`

## Design Choices

1. **Database Container (`mariadb:11.4`):** Matches XAMPP Control Panel's MariaDB engine while maintaining 100% PDO `mysql` driver compatibility with MySQL 8/9 on Ubuntu LAMP and WAMP.
2. **Frontend Container (`node:24.11.0-bookworm-slim` + `caddy:2.11.9-alpine`):** Both base images are already present locally; Caddy serves the SPA with clean history fallback and reverse-proxies `/api/*` directly to `backend:80` in 12 lines of config.
3. **Zero-Dependency `.env` & Dual-Alias DB Config:** `backend/config/db.php` parses repo-root `.env` without Composer, recognizes both `DB_NAME`/`DB_USER`/`DB_PASS` and Laravel-convention `DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD`, and auto-detects DDEV (`IS_DDEV_PROJECT=true`).
4. **Dynamic Local CORS:** `backend/config/bootstrap.php` permits `localhost:*`, `127.0.0.1:*`, `*.test` (Laragon/Herd), `*.ddev.site` (DDEV), `*.local` (LAMP/Apache vhosts), and explicit `PARKWISE_CORS_ORIGIN`.
5. **Metadata-Only `composer.json`:** Declares PHP `>=8.1` and required standard extensions (`pdo`, `pdo_mysql`, `json`, `mbstring`) with zero third-party packages so PhpStorm, NetBeans, Eclipse PDT, VS Code Intelephense, and DDEV auto-configure without running `composer install`.
