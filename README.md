# ParkWise — Campus Parking Management System

**Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**

ParkWise is a full-stack campus parking management system built with **React, TypeScript, Vite, Tailwind CSS, shadcn/ui** on the frontend and zero-dependency **vanilla PHP 8+ PDO + MySQL/MariaDB** on the backend — engineered to run effortlessly on both **XAMPP Control Panel** (Windows/Linux) and **Ubuntu 24.04 LTS (LAMP)**.

---

## Project Origin & Context

This project originated as a freelance full-stack integration and UI/UX redesign for **Rodney B. Bagay** and his sophomore BSIT groupmates at **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** from **September to December 2024**, submitted as their final term project for *CCS1201/ADV02: Introduction to Human Computer Interaction*.

- Their initial handover consisted of static HTML5/CSS3 pages organized into six standalone module folders without backend integration (preserved read-only in [`legacy/01-handover-html-css/`](./legacy/01-handover-html-css/)).
- Earlier iterations (`bcp-parking-system`, `parking-system-ni-rodney`, and `parkwise-system`) have been consolidated into this single repository, with all historical snapshots preserved under [`legacy/`](./legacy/) and Git lineage preserved on branches `legacy/rodney-v1` (hybrid PHP/React v2) and `legacy/supabase-experiment` (Dec 6–9 Supabase trial).
- Vanilla PHP + MySQL/MariaDB was intentionally chosen over Supabase so the student team can host, configure, and demonstrate the system locally via **Docker Compose**, **XAMPP Control Panel**, **WAMP**, **LAMP**, **Laragon**, **Laravel Herd**, **Laravel Sail**, or **DDEV** with zero cloud reliability issues.

---

## Key Features

- **BCP Campus Gate Operations (`GateOperations`)**:
  - **Guest (Without Sticker)**: Auto-generates unique campus Reference Numbers (`BCP-YYYYMMDD-XXXX`) on Time-In and computes duration-based fees (`₱`) on Time-Out.
  - **With BCP Sticker**: Records campus sticker numbers and applies admin-configurable sticker discounts.
  - **VIP Pass**: Dedicated VIP bays with fee-exempt Time-In and VIP-name Time-Out lookup.
- **4 Campus Vehicle Wheel Classes**: `2 Wheels` (Motorcycle/Scooter), `3 Wheels` (Tricycle/E-Trike), `4 Wheels` (Car/SUV/Van), and `6+ Wheels` (Truck/Bus/Delivery).
- **Live Parking Bay Map (`ParkingGrid`)**: 26 seeded campus bays across `2wheels`, `3_4wheels`, `6plus_wheels`, `vip`, and `pwd` zones with live duration/fee estimates and staff bay status controls (`available`, `reserved`, `maintenance`).
- **Role-Based Access Control (Server-Side PHP Sessions)**:
  - `admin`: Analytics dashboard, fee & sticker-discount configuration, bay status management, gate operations, all vehicles & sessions.
  - `attendant`: Gate Time-In / Time-Out, live bays, vehicle registry, operational metrics.
  - `customer`: Driver portal for registering own vehicles, viewing live bay availability & rates, viewing own history, and updating profile.
- **AI-Native Software Engineering v4.0 Harness**: Governed by [`AGENTS.md`](./AGENTS.md), [`.specify/memory/constitution.md`](./.specify/memory/constitution.md), [`docs/adr/`](./docs/adr/), and [`specs/001-parkwise-bcp-consolidation/`](./specs/001-parkwise-bcp-consolidation/).

---

## Quick Start

### Option A: Docker Compose (Recommended — Zero Host MySQL Required)

```bash
docker compose up --build
```
- Full campus app: `http://127.0.0.1:8480` (React SPA + Caddy reverse proxy to PHP 8.3 Apache + MariaDB 11.4 seeded from `database/schema.sql`)
- Direct PHP API health check: `http://127.0.0.1:8481/api/health.php`
- Override ports via `.env` (`PARKWISE_WEB_PORT`, `PARKWISE_API_PORT`)
- Run isolated containerized MariaDB 11.4 integration tests: `npm run test:docker`

### Option B: XAMPP Control Panel (Windows / Linux — BSIT Team Standard)

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`), create or import [`database/schema.sql`](./database/schema.sql). This creates database `parkwise_bcp` with tables and demo data.
3. By default, [`backend/config/db.php`](./backend/config/db.php) connects using standard XAMPP credentials (`127.0.0.1`, port `3306`, database `parkwise_bcp`, user `root`, empty password) or your root `.env` / gitignored `backend/config/db.local.php`.
4. Expose the PHP backend via `htdocs/parkwise` or `npm run dev:api`, then run `npm install && npm run dev` (`http://127.0.0.1:5173`).

### Option C: LAMP, WAMP, Laragon, Laravel Herd, Laravel Sail, or DDEV

See [`docs/development/local-environments.md`](./docs/development/local-environments.md) for dedicated setup guides across all 8 local runtimes, and [`docs/development/ide-setup.md`](./docs/development/ide-setup.md) for **PhpStorm, NetBeans, Eclipse PDT, CodeLite, VS Code, Sublime Text, and Notepad++**.

---

## Synthetic Demo Accounts

All seeded accounts in [`database/schema.sql`](./database/schema.sql) use synthetic academic data (RA 10173 compliant) and bcrypt-hashed passwords:

| Role | Email | Username | Password |
| --- | --- | --- | --- |
| **Admin** | `admin@bcp.edu.ph` | `admin` | `Admin@123` |
| **Gate Attendant** | `attendant@bcp.edu.ph` | `attendant` | `Attendant@123` |
| **Student Driver** | `student.demo@bcp.edu.ph` | `student_demo` | `Student@123` |

---

## Verification & Quality Gate

Run the single reproducible local verification gate (`scripts/verify.sh`):

```bash
npm run verify        # Local quality gate (SQLite isolated backend + frontend tests + build)
npm run test:docker   # Real containerized MariaDB 11.4 + Apache PHP 8.3 HTTP/RBAC tests
```

This executes in order with zero project-controlled warnings:
1. Secret & credential scan
2. Handwritten source file size check (`<= 500` physical lines; warning `> 400`)
3. PHP syntax lint (`php -l`) across all `backend/**/*.php`
4. TypeScript typecheck (`tsc --noEmit`)
5. ESLint (`eslint . --max-warnings=0`)
6. Frontend unit tests (`node --test src/lib/__tests__/*.test.ts`)
7. Backend PHP unit tests + real HTTP integration & RBAC negative-auth tests (`backend/tests/run.php` against isolated temp SQLite DB)
8. Vite production build (`npm run build`)

---

## Repository Structure

```text
parkwise/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Shared v4.0 agent contract & thin adapters
├── .specify/memory/constitution.md     # Project constitution & six-level controls
├── docs/                               # Context index & Architecture Decision Records (ADR-001..004)
├── specs/                              # Spec-driven delivery packages (Spec 001)
├── database/schema.sql                 # Idempotent MySQL/MariaDB schema & seed data
├── backend/                            # Vanilla PHP 8+ PDO REST API & automated tests
├── src/                                # React + TypeScript + Tailwind + shadcn/ui frontend
├── public/                             # Official BCP logo & campus vehicle imagery
├── scripts/                            # verify.sh, check-file-size.sh, dev.sh
└── legacy/                             # Read-only Sept–Dec 2024 historical snapshots
```
