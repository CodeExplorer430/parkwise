# ParkWise — AI Agent Context Index

Use this index for progressive disclosure (v4.0 Section 3.1). Load only the artifacts required for the active task.

## Governance & Contracts

| Artifact | Path | Trust / Role |
| --- | --- | --- |
| Shared Agent Contract | [AGENTS.md](../../AGENTS.md) | Authoritative execution contract |
| Constitution & Controls | [.specify/memory/constitution.md](../../.specify/memory/constitution.md) | Governing project profile |
| Planning & Gate Contract | [PLANS.md](../../PLANS.md) | Spec lifecycle & gates |
| Human Documentation | [README.md](../../README.md) | Setup & usage guide |

## Active Specifications

| ID | Spec Package | State |
| --- | --- | --- |
| `001` | [specs/001-parkwise-bcp-consolidation/](../../specs/001-parkwise-bcp-consolidation/spec.md) | Verified (Gate B1) |
| `002` | [specs/002-docker-ide-runtime-portability/](../../specs/002-docker-ide-runtime-portability/spec.md) | Active Docker, IDE & multi-runtime portability |

## Architecture Decision Records (ADRs)

| ID | Decision | Path |
| --- | --- | --- |
| `ADR-001` | Repository Consolidation & Legacy Preservation | [ADR-001](../adr/ADR-001-repository-consolidation-and-legacy-preservation.md) |
| `ADR-002` | Vanilla PHP 8+ PDO & MySQL/MariaDB Architecture | [ADR-002](../adr/ADR-002-vanilla-php-mysql-xampp-architecture.md) |
| `ADR-003` | Session Authentication & Server-Side RBAC | [ADR-003](../adr/ADR-003-session-authentication-and-server-side-rbac.md) |
| `ADR-004` | BCP Campus Pass Categories & Fee Calculation Model | [ADR-004](../adr/ADR-004-bcp-campus-pass-categories-and-fee-calculation.md) |
| `ADR-005` | Dockerized MariaDB Testing & Cross-Runtime Portability | [ADR-005](../adr/ADR-005-docker-testing-and-cross-runtime-portability.md) |

## Technical Source Map

- **Database Schema:** `database/schema.sql` (MySQL/MariaDB authoritative) & `backend/tests/test_schema_sqlite.sql` (isolated test mirror)
- **Backend Core:** `backend/config/{db,bootstrap}.php`, `backend/lib/{fee_calculator,validators}.php`
- **Backend REST API:** `backend/api/{health,vehicles,slots,sessions,fees,types,analytics}.php` and `backend/api/auth/{login,signup,logout,me}.php`
- **Frontend Core:** `src/types/parking.ts`, `src/lib/{api,auth,formatters}.ts(x)`
- **Frontend UI:** `src/pages/{Index,Login,SignUp,Dashboard,AdminDashboard}.tsx`, `src/components/dashboard/*`
- **Verification Gate:** `scripts/verify.sh`, `scripts/check-file-size.sh`, `scripts/test-docker.sh`, `backend/tests/run.php`, `src/lib/__tests__/formatters.test.ts`
- **Development Guides:** `docs/development/local-environments.md`, `docs/development/ide-setup.md`
- **Legacy Archive (Read-Only):** `legacy/README.md` (`01-handover-html-css`, `02-bcp-php-v1`, `03-hybrid-php-v2`) + Git branches `legacy/rodney-v1` & `legacy/supabase-experiment`
