# ParkWise — Agent Execution Contract (`AGENTS.md`)

> **Project:** ParkWise — Parking Management System for Bestlink College of the Philippines (BCP) - Millionaire's Village Campus  
> **Framework:** AI-Driven Software Engineering Framework v4.0 (risk-proportionate, spec-driven, independently verified)  
> **Authority Order:** Mandatory platform/legal constraints → `.specify/memory/constitution.md` → Active approved spec in `specs/` → `AGENTS.md` → Code/tests (evidence of as-built state, not requirement authority).

## 1. Project Identity & Scope

- **Stack:** React 18 + TypeScript + Vite 5 + Tailwind CSS + shadcn/ui (`src/`), Vanilla PHP 8+ PDO REST API (`backend/`), MySQL 8+ / MariaDB 10.4+ (`database/schema.sql`).
- **Deployment Targets:** Docker Compose (MariaDB 11.4 + PHP 8.3 + Caddy), DDEV, XAMPP, WAMP, LAMP (Ubuntu 24.04 LTS), Laragon, Laravel Herd, and Laravel Sail.
- **Explicit Non-Goals:** No Supabase/cloud backend lock-in, no heavy PHP frameworks (Laravel/Symfony), no Docker mandate for local XAMPP setup, no autonomous remote pushes/deployments, and do not touch sibling repos (e.g., `Rodney_SPMS`).
- **Historical Archive:** `legacy/` holds read-only Sept–Dec 2024 snapshots (`01-handover-html-css`, `02-bcp-php-v1`, `03-hybrid-php-v2`). Branch `legacy/rodney-v1` preserves the earlier hybrid Git history (`5ff310b`). Do not edit `legacy/` during feature work.

## 2. Progressive Context Loading

Load only what the task requires in order:
1. This file (`AGENTS.md`), `.specify/memory/constitution.md`, `PRODUCT.md`, and `DESIGN.md`.
2. `docs/ai/context-index.md` to locate exact ADRs, audits, active specs, API contracts, and schema.
3. Relevant spec package under `specs/<id>-<slug>/` and targeted source/test files.

## 3. Action-Class Boundaries

- **R (Read-only):** Allowed for inspection, search, and non-mutating diagnostics.
- **W (Local implementation):** Allowed within assigned local paths, synthetic test fixtures, and task-scoped temp resources (must clean up on pass/fail/interrupt).
- **P (Remote push / PR / hosted CI):** Requires explicit human task authorization.
- **I / D (Merge, release, production deploy, irreversible data/history deletion):** Human-only gate. Never self-approve.

## 4. Engineering Guardrails

- **Modularity (Source File Size):** First-party handwritten source files (`src/`, `backend/`, `scripts/`) MUST remain **<= 500 physical lines** (400-line warning threshold). Generated `src/components/ui/*` primitives and declarative SQL schemas are documented exceptions.
- **Zero-Warning Policy:** Target is zero compiler errors and zero project-controlled warnings (`npx tsc --noEmit`, `npx eslint . --max-warnings=0`, `php -l`, `npm run build`, automated tests). Never hide warnings with blanket suppressions.
- **Security & Privacy:**
  - Never commit secrets, passwords, `.env`, or `backend/config/db.local.php`.
  - Enforce authentication, RBAC (`admin`, `attendant`, `customer`), input validation, and transactional invariants server-side in PHP + SQL constraints — never rely on UI checks alone.
  - Use PDO prepared statements exclusively and `password_hash`/`password_verify`.
  - Respect RA 10173 (Philippine Data Privacy Act) data minimization: use synthetic fixtures in seed data and tests; never commit real student PII.
- **Testing:** Every behavioral change requires positive and negative/abuse-path verification (malformed input, 401/403/404/409, transactional integrity). Never weaken a legitimate test to pass.

## 5. Discovered Commands (Verified Manifest)

| Purpose | Command |
| --- | --- |
| Full local quality gate (Gate B1) | `npm run verify` (`bash scripts/verify.sh`) |
| Frontend dev server (Vite `:5173`) | `npm run dev` |
| Backend PHP API server (`127.0.0.1:8000`) | `npm run dev:api` |
| Combined Linux dev launcher | `bash scripts/dev.sh` |
| TypeScript check | `npx tsc --noEmit` |
| ESLint (zero warnings) | `npm run lint` |
| Frontend unit tests (Node native) | `npm test` |
| Backend PHP unit + HTTP integration tests (SQLite) | `npm run test:backend` |
| Containerized MariaDB 11.4 + Apache PHP 8.3 tests | `npm run test:docker` (`bash scripts/test-docker.sh`) |
| Full Dockerized local stack (`http://127.0.0.1:8480`) | `docker compose up --build` |
| Production frontend build | `npm run build` |

## 6. Evidence & Gate Discipline

- Use strict statuses: `PASS`, `FAIL`, `BLOCKED`, `NOT VERIFIED`, `N/A`, `WAIVED`.
- Bind verification results to the exact Git SHA, tool versions, and database driver (report SQLite-backed integration tests separately from live MySQL/MariaDB tests).
- Clean up all temporary test processes, temp DB files, and cookie jars before handoff.
