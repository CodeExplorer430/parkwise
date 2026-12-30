# Tasks & Traceability Matrix — Spec 001

| Task ID | Description | Requirement / Control | Write Paths | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| `T-01` | Consolidate repo into `parkwise`, preserve `legacy/rodney-v1`, archive `legacy/`, sanitize hardcoded DB credentials, promote BCP assets | REQ-01, CTL-BIZ-01, CTL-PRV-01 | `legacy/*`, `public/*`, `.gitignore` | Git branch check + secret scan (`PASS`) | `DONE` |
| `T-02` | Scaffold AI-Native v4.0 harness (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PLANS.md`, constitution, context index, ADR-001..004, Spec 001) | CTL-BIZ-01, CTL-OPS-01 | `AGENTS.md`, `.specify/*`, `docs/*`, `specs/001-*/*` | File & reference review (`PASS`) | `DONE` |
| `T-03` | Create idempotent MySQL/MariaDB schema (`database/schema.sql`) and SQLite test mirror | REQ-02..07, CTL-PRD-01, CTL-PRV-01 | `database/schema.sql`, `backend/tests/test_schema_sqlite.sql` | SQLite schema load & integration tests (`PASS`); Live MySQL (`NOT VERIFIED` locally) | `DONE` |
| `T-04` | Build PHP 8+ PDO config, bootstrap (CORS/session/RBAC), fee calculator, validators, and all REST API endpoints | REQ-02..07, CTL-PRD-01, CTL-PRD-02, CTL-COD-01 | `backend/config/*`, `backend/lib/*`, `backend/api/*` | `php -l` + 36 HTTP integration/RBAC tests (`PASS`) | `DONE` |
| `T-05` | Build PHP unit tests and real HTTP integration + negative-auth test suite | CTL-PRD-01, CTL-PRD-02, CTL-QLT-01 | `backend/tests/*` | 21 PHP unit + 36 HTTP/RBAC tests (`PASS`) | `DONE` |
| `T-06` | Rebuild React/TS/Tailwind/shadcn frontend with BCP branding, Gate Operations, live API wiring, WCAG 2.2 AA baseline, and TS unit tests | REQ-03..08, CTL-EXP-01, CTL-COD-01 | `index.html`, `package.json`, `vite.config.ts`, `eslint.config.js`, `tailwind.config.ts`, `src/*` | `tsc`, `eslint --max-warnings=0`, 5 `node --test`, `vite build` (`PASS`) | `DONE` |
| `T-07` | Add `README.md`, `scripts/{verify,check-file-size,dev}.sh`, execute full Gate B1 verification, populate `handoff.md`, clean up old directories | CTL-COD-01, CTL-OPS-01 | `README.md`, `scripts/*`, `specs/001-*/handoff.md` | `npm run verify` + resource & git audit (`PASS`) | `DONE` |
