# Technical Plan — Spec 001: ParkWise BCP Consolidation & Rebuild

- **Spec ID:** `001-parkwise-bcp-consolidation`
- **Linked ADRs:** `ADR-001`, `ADR-002`, `ADR-003`, `ADR-004`

## Architecture Summary

- **Frontend (`src/`):** React 18, TypeScript, Vite 5, Tailwind CSS, shadcn/ui, TanStack React Query, Recharts, Lucide icons. Communicates strictly via typed `src/lib/api.ts` using `/api/*.php` (proxied by Vite in dev, served directly by Apache/XAMPP in local deployment).
- **Backend (`backend/`):** Zero-dependency vanilla PHP 8+ PDO REST API organized cleanly into `config/` (`db.php`, `bootstrap.php`), `lib/` (`fee_calculator.php`, `validators.php`), and `api/` (`health.php`, `auth/*`, `vehicles.php`, `slots.php`, `sessions.php`, `fees.php`, `types.php`, `analytics.php`).
- **Database (`database/schema.sql`):** Authoritative idempotent MySQL/MariaDB schema (`parkwise_bcp`) plus isolated SQLite mirror (`backend/tests/test_schema_sqlite.sql`) for deterministic local automated HTTP tests.
- **Quality Gate (`scripts/verify.sh`):** Secret scan → `<= 500` LOC check → `php -l` → `tsc --noEmit` → `eslint --max-warnings=0` → `node --test` → PHP unit & real HTTP API integration tests → `vite build`.

## Risk & Rollback Strategy

- **Legacy safety:** Old scattered directories (`bcp-parking-system`, `parking-system-ni-rodney`, `parkwise-system`) remain untouched until Gate B1 passes completely.
- **Secret safety:** Legacy hardcoded DB passwords sanitized prior to first commit and enforced by automated secret scan in `scripts/verify.sh`.
- **Database portability:** All SQL queries avoid MySQL-only syntax inside PHP endpoints (or branch cleanly via PDO driver helper where date/time syntax differs) so both MySQL/MariaDB and SQLite integration tests execute identical business logic accurately.
