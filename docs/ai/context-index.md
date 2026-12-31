# ParkWise — AI Agent Context Index

Use this index for progressive disclosure (v4.0 Section 3.1). Load only the artifacts required for the active task.

## Governance & Contracts

| Artifact | Path | Trust / Role |
| --- | --- | --- |
| Shared Agent Contract | [AGENTS.md](../../AGENTS.md) | Authoritative execution contract |
| Constitution & Controls | [.specify/memory/constitution.md](../../.specify/memory/constitution.md) | Governing project profile |
| Planning & Gate Contract | [PLANS.md](../../PLANS.md) | Spec lifecycle & gates |
| Product Identity & Users | [PRODUCT.md](../../PRODUCT.md) | Impeccable product brief |
| Design System & Craft Floor | [DESIGN.md](../../DESIGN.md) | Visual tokens, typography & WCAG 2.2 AA rules |
| Codebase & Feature Audit v1 | [codebase-audit-2026-12-30.md](../audit/codebase-audit-2026-12-30.md) | Initial requirements gap & Impeccable audit |
| Security, RBAC & Debt Audit v2 | [codebase-audit-v2-2026-12-30.md](../audit/codebase-audit-v2-2026-12-30.md) | Post-Spec-007 RBAC/privacy, rate-limit & performance audit |
| Architecture Diagrams Pack | [diagrams.md](../architecture/diagrams.md) | 7 Mermaid architecture, ERD, sequence, fee & state diagrams |
| Role-Based User Manual | [USER-MANUAL.md](../user-manual/USER-MANUAL.md) | Driver, Gate Attendant & Admin operations guide (+ PDF) |
| Defense & Handover Guide | [DEFENSE-HANDOVER-GUIDE.md](../handover/DEFENSE-HANDOVER-GUIDE.md) | 5-min defense script, offline fallback, backup & reset runbook |
| OpenAPI 3.1 Specification | [openapi.yaml](../api/openapi.yaml) | Machine-readable contract for all 23 PHP REST endpoints |
| Human Documentation | [README.md](../../README.md) | Setup, CI badge, live links & visual tour |

## Active Specifications

| ID | Spec Package | State |
| --- | --- | --- |
| `001` | [specs/001-parkwise-bcp-consolidation/](../../specs/001-parkwise-bcp-consolidation/spec.md) | Verified (Gate B1) |
| `002` | [specs/002-docker-ide-runtime-portability/](../../specs/002-docker-ide-runtime-portability/spec.md) | Verified (Docker MariaDB 11.4 + Gate B1) |
| `003` | [specs/003-audit-full-features-impeccable-ui/](../../specs/003-audit-full-features-impeccable-ui/spec.md) | Verified (11/11 `.docx` features + Impeccable UI + WCAG 2.2 AA) |
| `004` | [specs/004-sidebar-app-shell-tablet-barcode-qr/](../../specs/004-sidebar-app-shell-tablet-barcode-qr/spec.md) | Verified (Sidebar App Shell + Tablet + QR/Barcode + Live Free Cloud) |
| `005` | [specs/005-thermal-pos-security-hardware-polish/](../../specs/005-thermal-pos-security-hardware-polish/spec.md) | Verified (Isolated Thermal POS, Hardware Suite, Security & Live Cloud) |
| `006` | [specs/006-mobile-qr-avatar-campus-suite/](../../specs/006-mobile-qr-avatar-campus-suite/spec.md) | Verified (Mobile QR Zoom, Profile Photos, Watchlist, Kiosk & Audit Trail) |
| `007` | `007-business-logic-discrepancy-remediation` | Verified (8 Business-Logic Discrepancies Fixed + Live Cloud) |
| `008` | `008-rbac-onboarding-hardening-docs-pack` | Verified (RBAC Lockdown, Role Onboarding, Hardening, Diagrams, User Manual PDF, OpenAPI & CI) |
| `009` | `009-dynamic-slots-stack-upgrade-e2e-handover` | Verified (Dynamic Zones/Bays/Settings, RR7+Vite8+TW4 0-Vuln, Playwright E2E, Demo Video & Handover Scripts) |

## Architecture Decision Records (ADRs)

| ID | Decision | Path |
| --- | --- | --- |
| `ADR-001` | Repository Consolidation & Legacy Preservation | [ADR-001](../adr/ADR-001-repository-consolidation-and-legacy-preservation.md) |
| `ADR-002` | Vanilla PHP 8+ PDO & MySQL/MariaDB Architecture | [ADR-002](../adr/ADR-002-vanilla-php-mysql-xampp-architecture.md) |
| `ADR-003` | Session Authentication & Server-Side RBAC | [ADR-003](../adr/ADR-003-session-authentication-and-server-side-rbac.md) |
| `ADR-004` | BCP Campus Pass Categories & Fee Calculation Model | [ADR-004](../adr/ADR-004-bcp-campus-pass-categories-and-fee-calculation.md) |
| `ADR-005` | Dockerized MariaDB Testing & Cross-Runtime Portability | [ADR-005](../adr/ADR-005-docker-testing-and-cross-runtime-portability.md) |
| `ADR-006` | Full 11-Module Campus Feature Set, Realistic Vehicle Taxonomy & Impeccable Design System | [ADR-006](../adr/ADR-006-full-campus-feature-set-and-design-system.md) |
| `ADR-007` | Sidebar App Shell, Barcode/QR Gate Ticketing & $0 Free-Tier Cloud Architecture | [ADR-007](../adr/ADR-007-sidebar-app-shell-barcode-qr-and-free-cloud.md) |
| `ADR-008` | Isolated Thermal POS Print Engine, Asia/Manila Timezone & Production Security Hardening | [ADR-008](../adr/ADR-008-isolated-thermal-printing-manila-tz-and-security-hardening.md) |
| `ADR-009` | DB-Persisted Avatars, Full-Screen Mobile QR Zoom & Campus Security Suite | [ADR-009](../adr/ADR-009-db-avatar-storage-mobile-qr-zoom-and-campus-security-suite.md) |

## Technical Source Map

- **Database Schema:** `database/schema.sql` (MySQL/MariaDB authoritative) & `backend/tests/test_schema_sqlite.sql` (isolated test mirror)
- **Backend Core:** `backend/config/{db,bootstrap}.php`, `backend/lib/{fee_calculator,validators}.php`
- **Backend REST API:** `backend/api/{health,vehicles,slots,sessions,fees,types,analytics,customers,notifications}.php` and `backend/api/auth/{login,signup,logout,me,forgot_password,reset_password}.php`
- **Frontend Core:** `src/types/parking.ts`, `src/lib/{api,auth,formatters,accessibility,offlineQueue,barcode}.ts(x)`
- **Frontend UI:** `src/pages/{Index,Login,SignUp,ForgotPassword,Dashboard,AdminDashboard}.tsx`, `src/components/layout/{AppShell,CommandPalette,AccessibilityMenu,Footer,Header}.tsx`, `src/components/dashboard/*`
- **Cloud & Deployment:** `render.yaml`, `vercel.json`, `netlify.toml`, `docker/entrypoint.sh`, `scripts/{render-keepalive.sh,seed-remote-db.php}`, `.github/workflows/render-keepalive.yml`, `docs/deployment/free-tier-cloud-deploy.md`
- **PWA & Assets:** `public/manifest.webmanifest`, `public/sw.js`, `public/images/bcp-mv-campus-hero.jpg`, `public/fonts/*`
- **Verification Gate:** `scripts/verify.sh`, `scripts/check-file-size.sh`, `scripts/test-docker.sh`, `backend/tests/run.php`, `src/lib/__tests__/formatters.test.ts`
- **Development Guides:** `docs/development/local-environments.md`, `docs/development/ide-setup.md`
- **Legacy Archive (Read-Only):** `legacy/README.md` (`01-handover-html-css`, `02-bcp-php-v1`, `03-hybrid-php-v2`) + Git branches `legacy/rodney-v1` & `legacy/supabase-experiment`
