# ADR-005: Dockerized MariaDB Testing & Cross-IDE / Multi-Runtime Portability

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

Under Spec 001, automated backend integration tests ran against an isolated SQLite mirror (`backend/tests/test_schema_sqlite.sql`), leaving live MySQL/MariaDB schema import (`CHK-10`) unverified without touching host workstation MySQL. Additionally, contributors and student maintainers use diverse PHP IDEs/editors (PhpStorm, NetBeans, Eclipse PDT, CodeLite, VS Code, Sublime Text, Notepad++) and local runtime stacks (LAMP, WAMP, XAMPP, Laragon, Laravel Herd, Laravel Sail, DDEV, Docker).

## Decision

1. Add a clean Docker Compose stack (`mariadb:11.4`, `php:8.3-apache`, and multi-stage `node:24.11.0-bookworm-slim` + `caddy:2.11.9-alpine`) plus an ephemeral containerized test harness (`docker-compose.test.yml` + `scripts/test-docker.sh`) using unique run-scoped project IDs, tmpfs storage, dynamic host ports, and guaranteed `trap` teardown (`docker compose down -v --remove-orphans`).
2. Make `backend/config/db.php` and `backend/config/bootstrap.php` runtime-agnostic by parsing `.env` natively without Composer, supporting both `DB_NAME`/`DB_USER`/`DB_PASS` and `DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD` aliases, auto-detecting DDEV (`IS_DDEV_PROJECT=true`), and permitting standard local dev CORS hosts (`localhost`, `127.0.0.1`, `*.test`, `*.ddev.site`, `*.local`).
3. Standardize editor behavior via `.editorconfig`, metadata-only `composer.json` (zero dependencies), portable `.vscode/*` & `parkwise.sublime-project`, comprehensive IDE `.gitignore` patterns, `.ddev/config.yaml`, and concise setup guides under `docs/development/`.

## Consequences

- `database/schema.sql` and all 36 HTTP/RBAC/transactional API tests are verified continuously against real MariaDB 11.4 without touching host MySQL.
- Every major PHP IDE/editor and local PHP runtime stack works cleanly out of the box with zero Composer lock-in.
