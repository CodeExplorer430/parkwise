# ParkWise — Campus Parking Management System

[![ParkWise CI — Gate B1](https://github.com/CodeExplorer430/parkwise/actions/workflows/ci.yml/badge.svg)](https://github.com/CodeExplorer430/parkwise/actions/workflows/ci.yml)

**Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**  
*Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, Quezon City*

> **Live Campus Portal ($0/mo Cloud):** [https://parkwise-bcp.vercel.app](https://parkwise-bcp.vercel.app)  
> **Guardhouse Live Kiosk TV (No Login):** [https://parkwise-bcp.vercel.app/kiosk](https://parkwise-bcp.vercel.app/kiosk)  
> **Backend API Health (PHT):** [https://parkwise-api-cyd2.onrender.com/api/health.php](https://parkwise-api-cyd2.onrender.com/api/health.php) *(Render Free Singapore + TiDB Cloud Serverless Singapore — wakes in ~20–30s after 15m idle)*

ParkWise is a full-stack campus parking management system built with **React 18, TypeScript (strict), Vite 5 (route-lazy), Tailwind CSS, and shadcn/ui** on the frontend and zero-dependency **vanilla PHP 8.3+ PDO + MySQL/MariaDB/TiDB** on the backend. Designed for daylight gate-booth readability, WCAG 2.2 Level AA accessibility, RA 10173 privacy enforcement, isolated `58mm`/`80mm`/`A4` thermal POS printing, and zero-cost portability across **Vercel + Render + TiDB Cloud**, **Docker Compose**, **XAMPP**, **WAMP**, **LAMP**, **Laragon**, **Laravel Herd**, **Laravel Sail**, and **DDEV**.

---

## Documentation, Diagrams & User Manual

| Resource | Path | Description |
| --- | --- | --- |
| **Role-Based User Manual (Markdown)** | [`docs/user-manual/USER-MANUAL.md`](./docs/user-manual/USER-MANUAL.md) | Step-by-step operations guide for Drivers, Gate Attendants, and Admins |
| **Print-Ready User Manual (PDF)** | [`docs/user-manual/ParkWise-BCP-User-Manual.pdf`](./docs/user-manual/ParkWise-BCP-User-Manual.pdf) | Paginated BCP-branded A4 PDF ready for printing or BSIT handover |
| **Architecture & Technical Diagrams** | [`docs/architecture/diagrams.md`](./docs/architecture/diagrams.md) | 7 Mermaid diagrams (Cloud/Local, 12-Table ERD, RBAC, Sequence, Fee Tree, Bay States, Thermal POS) |
| **OpenAPI 3.1 REST Specification** | [`docs/api/openapi.yaml`](./docs/api/openapi.yaml) | Complete contract for all 20 PHP REST endpoints, cookie auth & status codes |
| **Security, RBAC & Debt Audit v2** | [`docs/audit/codebase-audit-v2-2026-12-30.md`](./docs/audit/codebase-audit-v2-2026-12-30.md) | Post-Spec-007 security, RBAC/privacy, performance & dependency audit |
| **$0 Free-Tier Cloud Deploy Guide** | [`docs/deployment/free-tier-cloud-deploy.md`](./docs/deployment/free-tier-cloud-deploy.md) | TiDB Cloud Serverless (`$0` cap) + Render Docker + Vercel/Netlify proxy |

---

## Interactive Walkthrough Demo

![ParkWise BCP Campus Walkthrough Demo](./docs/media/parkwise-demo.gif)

> Full MP4 video recording: [`docs/media/parkwise-demo.mp4`](./docs/media/parkwise-demo.mp4)

---

## Visual Tour

| Campus Landing & Live Rate Schedule | Split-Pane Gate Desk & Light Cool-Slate Sidebar |
| --- | --- |
| ![ParkWise Landing Hero](./docs/media/landing-hero.png) | ![ParkWise Gate Operations](./docs/media/gate-operations.png) |
| **Guardhouse Live Kiosk TV (`/kiosk`)** | **Admin Analytics & Shift Cash Reconciliation** |
| ![ParkWise Guardhouse Kiosk](./docs/media/kiosk-display.png) | ![ParkWise Admin Analytics](./docs/media/admin-analytics.png) |
| **Hardware Diagnostics & ESC/POS Suite (Staff Only)** | **30-Bay Live Campus Map** |
| ![ParkWise Hardware Diagnostics](./docs/media/hardware-diagnostics.png) | ![ParkWise Live Campus Bays](./docs/media/live-parking-bays.png) |

<details>
<summary>Mobile Zoomed QR, Isolated 80mm Thermal Slip & Tablet Views</summary>

| Mobile Full-Screen Zoomed QR (`390×844` + Wake Lock) | Isolated 80mm Thermal Entry Claim Stub (Zero Bleed) |
| --- | --- |
| ![Mobile Zoomed QR](./docs/media/mobile-zoomed-qr.png) | ![Thermal 80mm Entry Stub](./docs/media/thermal-80mm-stub.png) |
| **Tablet Landscape (`1024×768`)** | **Tablet Portrait (`768×1024`)** |
| ![ParkWise Tablet Landscape](./docs/media/tablet-landscape.png) | ![ParkWise Tablet Portrait](./docs/media/tablet-portrait.png) |

</details>

---

## Project Origin & Context

This project originated as a freelance full-stack integration and UI/UX redesign for **Rodney B. Bagay** and his sophomore BSIT groupmates at **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** (September–December 2024), developed for *CCS1201/ADV02: Introduction to Human Computer Interaction*.

- Original static HTML5/CSS3 handover preserved read-only under [`legacy/01-handover-html-css/`](./legacy/01-handover-html-css/) and Git branches `legacy/rodney-v1` and `legacy/supabase-experiment`.
- Requirements traceability against [`docs/Core-Features-and-Requirements-of-Parking-System.docx`](./docs/Core-Features-and-Requirements-of-Parking-System.docx) is documented in [`docs/audit/codebase-audit-2026-12-30.md`](./docs/audit/codebase-audit-2026-12-30.md) and [`docs/audit/codebase-audit-v2-2026-12-30.md`](./docs/audit/codebase-audit-v2-2026-12-30.md).

---

## Complete Feature Suite (Specs 001–008)

1. **Strict RBAC, RA 10173 Privacy & Role-Based Onboarding:** Server-enforced role separation (`admin`, `attendant`, `customer`) with DB-backed rate limiting (`HTTP 429`), persistent TiDB/MariaDB sessions (`php_sessions`), RA 10173 bay scrubbing (drivers only see their own parked vehicle/reservation details), staff-only Hardware/ESC-POS & Sticker activation, self-service Change Password, and tailored first-run **Onboarding Walkthroughs** + `?` Help dialog.
2. **Isolated `58mm`/`80mm`/`A4` Thermal POS Engine & Virtual ESC/POS Simulator:** Hidden-iframe print spooler (zero modal backdrop or dashboard bleed), zero-dep ESC/POS binary builder (`.escpos.bin` + optional WebSerial), Shift Closing **80mm Z-Reading**, printable **A4 Campus Gate Rate Poster**, and pre-shift **Hardware Readiness Diagnostics**.
3. **Code 128B & ISO 18004 QR Ticketing + Mobile Zoom Lightbox:** USB HID keyboard wedge, multi-camera scanner, **Decode QR from Image** (`jsqr`), and tap-to-zoom full-screen mobile QR with **Screen Wake Lock** and **Save QR PNG**.
4. **Universal Profile Photos & Digital BCP Parking Passes:** Client-side `256×256` Canvas crop & WebP/JPEG compression stored safely in `users.avatar_url` (validated via PHP `getimagesizefromstring()` — survives Render Free restarts at `$0/mo`) and shown across Profile, Sidebar, Admin Directory, and Digital Passes.
5. **Campus Security Watchlist, 30-Min Reservations & Immutable Audit Trail:** Flagged/blocked plate enforcement on Gate Time-In (with Admin override), 30-minute bay holds with lazy auto-expiration & gate auto-claim, Lost Claim Stub penalty (`+₱50`), walk-in vehicle session backfill, and CSV-exportable **Security & Operations Audit Trail**.
6. **Guardhouse Kiosk Display (`/kiosk`), Offline PWA & Asia/Manila PHT Parity:** Public 15s auto-refreshing occupancy board, calendar-day PHT analytics & Cash/GCash/Maya reconciliation, offline check-in sync queue (`parkwise-bcp-v5`), mobile PWA install banner, and React `ErrorBoundary` + `React.lazy()` code-splitting (`86.6 kB` initial JS).

---

## Allowed Campus Vehicles & Parking Schedule

| Vehicle Category | Free Grace | Base Rate | Hourly After | Daily Cap | BCP Sticker Discount |
| --- | --- | --- | --- | --- | --- |
| **Bicycle / E-Bike** | `60 mins` | `₱5.00` | `+₱5.00/hr` | `₱20.00` | **FREE (100% off)** |
| **Motorcycle / Scooter (2 Wheels)** | `15 mins` | `₱20.00` | `+₱10.00/hr` | `₱80.00` | **50% off** |
| **Tricycle / E-Trike (3 Wheels)** | `15 mins` | `₱25.00` | `+₱15.00/hr` | `₱120.00` | **50% off** |
| **Car / Sedan / SUV (4 Wheels)** | `15 mins` | `₱40.00` | `+₱20.00/hr` | `₱220.00` | **50% off** |
| **School Service / Utility Van** | `30 mins` | `₱60.00` | `+₱25.00/hr` | `₱300.00` | **50% off** |

---

## Quick Start

### Option A: Docker Compose (Recommended — Zero Host MySQL Required)

```bash
docker compose up --build
```

- **Full Application (Caddy + React SPA + PHP API):** `http://127.0.0.1:8480`
- **Guardhouse Live Kiosk TV:** `http://127.0.0.1:8480/kiosk`
- **Direct PHP API Health Check:** `http://127.0.0.1:8481/api/health.php`

### Option B: XAMPP Control Panel (Windows / Linux — BSIT Team Standard)

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) and import [`database/schema.sql`](./database/schema.sql).
3. Run `npm install && npm run dev:api` and `npm run dev` (`http://127.0.0.1:5173`).

### Option C: 8 Local Runtimes & 7 IDEs

- **8 Local Runtime Guides (Docker, XAMPP, WAMP, LAMP, Laragon, Herd, Sail, DDEV):** [`docs/development/local-environments.md`](./docs/development/local-environments.md)
- **7 IDE / Editor Guides (PhpStorm, NetBeans, Eclipse PDT, CodeLite, VS Code, Sublime Text, Notepad++):** [`docs/development/ide-setup.md`](./docs/development/ide-setup.md)

---

## Synthetic Demo Accounts

All seeded accounts in [`database/schema.sql`](./database/schema.sql) use synthetic Philippine campus identities (RA 10173 compliant) with bcrypt-hashed passwords:

| Role | Name | Email | Username | Password |
| --- | --- | --- | --- | --- |
| **Admin** | Engr. Roberto Mendoza | `admin@bcp.edu.ph` | `admin` | `Admin@123` |
| **Gate Attendant** | Marco Villanueva | `attendant@bcp.edu.ph` | `attendant` | `Attendant@123` |
| **Student Driver** | Paolo Santos (BSIT 2B) | `student.demo@bcp.edu.ph` | `student_demo` | `Student@123` |

---

## Verification & Quality Gates

```bash
npm run verify        # Full Gate B1 (8 checks: secrets, <=400 LOC, php -l, strict tsc, eslint 0/0, 15 frontend + 26 PHP unit + 61 SQLite HTTP/RBAC, Vite build)
npm run test:docker   # Ephemeral containerized MariaDB 11.4 + Apache PHP 8.3 integration & RBAC suite (61 assertions)
```

---

## Repository Structure

```text
parkwise/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Shared AI-Driven SE v4.0 contract & adapters
├── PRODUCT.md / DESIGN.md              # Impeccable product brief & WCAG 2.2 AA design system
├── .github/workflows/ci.yml            # Free GitHub Actions CI running Gate B1
├── docs/                               # Architecture diagrams, User Manual (MD+PDF), OpenAPI 3.1, Audits, ADRs (001–009), dev guides & media
├── specs/                              # Spec-driven delivery packages (Specs 001–008)
├── database/schema.sql                 # Idempotent 12-table MySQL/MariaDB/TiDB schema & synthetic PH seed data
├── backend/                            # Zero-dependency vanilla PHP 8.3+ PDO REST API (20 endpoints) & automated tests
├── src/                                # Strict TypeScript React 18 + Vite 5 + Tailwind + shadcn/ui frontend
├── public/                             # Official BCP seal, campus hero, self-hosted fonts, PWA SW v5
├── docker/ & docker-compose.yml        # MariaDB 11.4 + PHP 8.3 Apache + Node 24/Caddy stack
├── scripts/                            # verify.sh, test-docker.sh, check-file-size.sh, seed-remote-db.php, render-keepalive.sh
└── legacy/                             # Read-only Sept–Dec 2024 historical snapshots
```

---

## License & Institutional Credits

© 2024–2026 **ParkWise Campus Parking System**. Built for **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** (BSIT *CCS1201/ADV02: Introduction to Human Computer Interaction* project for Rodney B. Bagay & team).  
Official campus aerial building photography courtesy of [Bestlink College of the Philippines (`bcp.edu.ph`)](https://bcp.edu.ph/about).
