# ParkWise Constitution & Six-Level Control Profile

> **Version:** 1.0 (adopted under AI-Driven Software Engineering Framework v4.0)  
> **Project:** ParkWise — Parking Management System for Bestlink College of the Philippines (BCP) - Millionaire's Village Campus  
> **Origin:** Freelance integration & UI/UX redesign for Rodney B. Bagay and BSIT sophomore groupmates (CCS1201/ADV02: Introduction to Human Computer Interaction, Sept–Dec 2024).

## Core Principles

1. **XAMPP-First Simplicity & Ubuntu LAMP Parity:** Keep the backend in zero-dependency vanilla PHP 8+ PDO and MySQL/MariaDB so BCP BSIT students can run the system via XAMPP Control Panel without Composer, Docker, or cloud services, while running identically on Ubuntu 24.04 LTS.
2. **BCP Campus Domain Authenticity:** Support real campus parking operations — Pass Categories (**Guest / Without Sticker** with auto Reference Number, **With BCP Sticker**, **VIP**), Vehicle Wheel Classes (**2 Wheels**, **3 Wheels**, **4 Wheels**, **6+ Wheels**), zoned slots (`M-*`, `C-*`, `T-*`, `VIP-*`, `PWD-*`), and Philippine Peso (`₱`) fee calculation.
3. **Server-Side Security & Data Integrity:** Enforce authentication, RBAC (`admin`, `attendant`, `customer`), input validation, and transactional slot/session invariants on the PHP backend and SQL schema — never trust client-side state alone.
4. **Modularity & Zero-Warning Hygiene:** Keep every handwritten first-party source file `<= 500` physical lines (400-line warning threshold) and maintain zero compiler errors and zero project-controlled warnings.
5. **Honest Evidence & Preserved Provenance:** Never fabricate test passes, never relabel SQLite tests as live MySQL evidence, never commit secrets, and preserve historical iterations read-only under `legacy/` and branch `legacy/rodney-v1`.

## Six-Level Control Register

| Level | ID | Priority | Control | Verification Method |
| --- | --- | --- | --- | --- |
| 1. Business | CTL-BIZ-01 | P0 | Scope limited to BCP Millionaire's Village Campus parking operations; explicit non-goals preserved (`Rodney_SPMS` untouched, no Supabase) | Constitution + Spec `001` review |
| 1. Privacy | CTL-PRV-01 | P0 | RA 10173 data minimization awareness: synthetic seed data only, no real student PII, zero hardcoded secrets in Git | Secret scan in `scripts/verify.sh` + schema inspection |
| 2. Product | CTL-PRD-01 | P0 | Gate Time-In/Out invariants: no double-occupied slot, no duplicate active plate, atomic slot+session transactions, unique `BCP-YYYYMMDD-XXXX` reference numbers | `backend/tests/run.php` positive & negative-path assertions |
| 2. Product | CTL-PRD-02 | P0 | Server-side RBAC: `admin` manages fees/types/slots/all records; `attendant` manages gate sessions/slots/vehicles; `customer` accesses only own profile, vehicles, and own history | `backend/tests/run.php` 401/403 negative-auth tests |
| 3. Experience | CTL-EXP-01 | P1 | WCAG 2.2 Level AA baseline: semantic landmarks, explicit `<label>` bindings, non-color-only slot status badges, loading/empty/error/unauthorized states, confirmation dialogs for destructive actions | Code review + manual UAT checklist |
| 4. Quality | CTL-QLT-01 | P1 | Deterministic ₱ fee calculation (Guest/Sticker/VIP, multipliers, daily cap) and consistent structured JSON error responses (`{ error, code, details? }`) | `backend/tests/unit_fee_calculator.php` + `src/lib/__tests__/formatters.test.ts` |
| 5. Code | CTL-COD-01 | P0 | PDO prepared statements only, `password_hash`/`password_verify`, `session_regenerate_id(true)`, `<= 500` LOC handwritten files, zero compiler/lint warnings | `scripts/verify.sh` (`npm run verify`) |
| 6. Ops | CTL-OPS-01 | P1 | Idempotent `database/schema.sql`, `.env.example`, gitignored `db.local.php`, XAMPP & Ubuntu runbooks, zero leaked test processes/files | `README.md` + cleanup audit in `handoff.md` |

## Documented File-Size Exceptions

- `src/components/ui/*`: Machine-generated shadcn/ui primitives (Radix wrappers).
- `database/schema.sql` and `backend/tests/test_schema_sqlite.sql`: Declarative SQL schemas/seeds.
- `legacy/*`: Sealed historical snapshots (read-only).
