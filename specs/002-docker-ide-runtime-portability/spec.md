# Specification — 002: Dockerized Testing, Cross-IDE & Multi-Runtime Portability

- **Spec ID:** `002-docker-ide-runtime-portability`
- **State:** `IN_IMPLEMENTATION`

## 1. Functional Requirements

- **REQ-201 (Dockerized MariaDB 11.4 + PHP 8.3 Testing):** Provide `docker/backend.Dockerfile`, `docker-compose.yml`, `docker-compose.test.yml`, and `scripts/test-docker.sh` (`npm run test:docker`) that spin up an isolated ephemeral `mariadb:11.4` container (loading `database/schema.sql` verbatim) + `php:8.3-apache` backend container, execute the full 36-assertion HTTP/RBAC/transactional suite (`backend/tests/run.php`) with `driver=mysql` verified, and guarantee `docker compose down -v --remove-orphans` teardown on pass/fail/interrupt.
- **REQ-202 (Full-Stack Containerized Preview):** Provide multi-stage `docker/frontend.Dockerfile` + `docker/Caddyfile` (using cached `node:24.11.0-bookworm-slim` + `caddy:2.11.9-alpine`) so `docker compose up --build` delivers a complete SPA + API + MariaDB stack on `http://localhost:3000`.
- **REQ-203 (Multi-Runtime Local Portability):** Ensure `backend/config/db.php`, `backend/config/bootstrap.php`, `backend/router.php`, `backend/.htaccess`, and `.ddev/config.yaml` run cleanly across **LAMP, WAMP, XAMPP, Laragon, Laravel Herd, Laravel Sail, DDEV, and Docker Compose** without editing source code.
- **REQ-204 (Cross-IDE & Editor Compatibility):** Provide `.editorconfig`, metadata-only `composer.json` (zero runtime dependencies), `.vscode/{extensions,settings}.json`, portable `parkwise.sublime-project`, expanded IDE `.gitignore`, and `docs/development/ide-setup.md` covering **PhpStorm, Apache NetBeans, Eclipse PDT, CodeLite, VS Code, Sublime Text, and Notepad++**.
- **REQ-205 (GitHub Audit & Reconciliation):** Reconcile local `main` with renamed `CodeExplorer430/parkwise` (preserving `legacy/supabase-experiment` at `69d52af`) and document the `gh` CLI disposition recommendation for `CodeExplorer430/parking-system`.

## 2. Invariants & Negative Paths

- Containerized tests MUST NEVER collide with host MySQL (`3306`), host Apache (`80`), or existing Docker stacks (enforced via unique `COMPOSE_PROJECT_NAME`, ephemeral tmpfs storage, and dynamically allocated host port).
- Containerized tests MUST NOT leak containers, networks, or volumes after pass, failure, or `SIGINT`/`SIGTERM`.
- Backend `.htaccess` and `router.php` MUST deny web access to `backend/config/*`, `backend/lib/*`, and `backend/tests/*`.
- `.env` parsing in `backend/config/db.php` MUST NOT override explicit process environment variables (so Docker/DDEV/test env vars always take precedence).
