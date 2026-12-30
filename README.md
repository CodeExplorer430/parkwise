# ParkWise — Campus Parking Management System

**Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**

ParkWise is a full-stack campus parking management system built with **React, TypeScript, Vite, Tailwind CSS, shadcn/ui** on the frontend and zero-dependency **vanilla PHP 8+ PDO + MySQL/MariaDB** on the backend — engineered to run effortlessly on both **XAMPP Control Panel** (Windows/Linux) and **Ubuntu 24.04 LTS (LAMP)**.

---

## Project Origin & Context

This project originated as a freelance full-stack integration and UI/UX redesign for **Rodney B. Bagay** and his sophomore BSIT groupmates at **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** from **September to December 2024**, submitted as their final term project for *CCS1201/ADV02: Introduction to Human Computer Interaction*.

- Their initial handover consisted of static HTML5/CSS3 pages organized into six standalone module folders without backend integration (preserved read-only in [`legacy/01-handover-html-css/`](./legacy/01-handover-html-css/)).
- Earlier iterations (`bcp-parking-system`, `parking-system-ni-rodney`, and `parkwise-system`) have been consolidated into this single repository, with all historical snapshots preserved under [`legacy/`](./legacy/) and the hybrid prototype's Git history preserved on branch `legacy/rodney-v1`.
- Vanilla PHP + MySQL/MariaDB was intentionally chosen over Supabase so the student team can host, configure, and demonstrate the system locally via **XAMPP Control Panel** with zero cloud reliability issues.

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

### Option A: XAMPP Control Panel (Windows / Linux — Recommended for BSIT Team)

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`), create or import [`database/schema.sql`](./database/schema.sql). This creates database `parkwise_bcp` with tables and demo data.
3. By default, [`backend/config/db.php`](./backend/config/db.php) connects using standard XAMPP credentials (`127.0.0.1`, port `3306`, database `parkwise_bcp`, user `root`, empty password). If your MySQL password is set, copy `backend/config/db.local.example.php` to `backend/config/db.local.php` (gitignored) and enter your credentials.
4. Expose the PHP backend:
   - Either copy/symlink this repo into `xampp/htdocs/parkwise` (API reachable at `http://localhost/parkwise/backend/api`), **or** run PHP's built-in server: `npm run dev:api`.
5. Install frontend dependencies and start Vite:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://127.0.0.1:5173`. (If using XAMPP Apache instead of `npm run dev:api`, create `.env` from `.env.example` and set `VITE_BACKEND_URL=http://localhost/parkwise/backend`.)

### Option B: Ubuntu 24.04 LTS (Native MySQL/MariaDB + PHP CLI + Vite)

1. Import the database schema:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. Copy `backend/config/db.local.example.php` → `backend/config/db.local.php` and set your local MySQL password (or export `DB_USER` / `DB_PASS`).
3. Install dependencies and launch both PHP API (`:8000`) and Vite (`:5173`):
   ```bash
   npm install
   bash scripts/dev.sh
   ```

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
npm run verify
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
