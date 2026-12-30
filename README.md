# ParkWise — Campus Parking Management System

**Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**  
*Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, Quezon City*

> **Live Demo (Free-Tier Cloud):** [https://parkwise-bcp.vercel.app](https://parkwise-bcp.vercel.app)  
> **Backend API Health:** [https://parkwise-api-cyd2.onrender.com/api/health.php](https://parkwise-api-cyd2.onrender.com/api/health.php) *(Render Free Singapore + TiDB Cloud Serverless Singapore — first request after 15m idle wakes in ~20–30s)*

ParkWise is a full-stack campus parking management system built with **React 18, TypeScript, Vite 5, Tailwind CSS, and shadcn/ui** on the frontend and zero-dependency **vanilla PHP 8+ PDO + MySQL/MariaDB** on the backend. Designed for daylight gate-booth readability, WCAG 2.2 Level AA accessibility, and zero-cloud local dependability across **Docker Compose**, **XAMPP Control Panel**, **WAMP**, **LAMP**, **Laragon**, **Laravel Herd**, **Laravel Sail**, and **DDEV**.

---

## Interactive Walkthrough Demo

![ParkWise BCP Campus Walkthrough Demo](./docs/media/parkwise-demo.gif)

> Full MP4 video recording: [`docs/media/parkwise-demo.mp4`](./docs/media/parkwise-demo.mp4)

---

## Visual Tour

| Campus Landing & Live Rate Schedule | Split-Pane Gate Desk & Light Cool-Slate Sidebar |
| --- | --- |
| ![ParkWise Landing Hero](./docs/media/landing-hero.png) | ![ParkWise Gate Operations](./docs/media/gate-operations.png) |
| **30-Bay Live Campus Map** | **Admin Analytics & Shift Cash Reconciliation** |
| ![ParkWise Live Campus Bays](./docs/media/live-parking-bays.png) | ![ParkWise Admin Analytics](./docs/media/admin-analytics.png) |
| **Tablet Landscape (1024×768 — Icon-Rail + Split Gate)** | **Tablet Portrait (768×1024 — Icon-Rail + Live Bays)** |
| ![ParkWise Tablet Landscape](./docs/media/tablet-landscape.png) | ![ParkWise Tablet Portrait](./docs/media/tablet-portrait.png) |

<details>
<summary>Mobile Responsive View (390×844)</summary>

![ParkWise Mobile Responsive](./docs/media/mobile-responsive.png)

</details>

---

## Project Origin & Context

This project originated as a freelance full-stack integration and UI/UX redesign for **Rodney B. Bagay** and his sophomore BSIT groupmates at **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** (September–December 2024), developed for *CCS1201/ADV02: Introduction to Human Computer Interaction*.

- The original handover consisted of static HTML5/CSS3 pages organized into standalone module folders without backend APIs (preserved read-only in [`legacy/01-handover-html-css/`](./legacy/01-handover-html-css/)).
- Earlier iterations (`bcp-parking-system`, `parking-system-ni-rodney`, and `parkwise-system`) were consolidated into this single repository, preserving historical snapshots under [`legacy/`](./legacy/) and Git branches `legacy/rodney-v1` and `legacy/supabase-experiment`.
- Full technical requirements traceability against [`docs/Core-Features-and-Requirements-of-Parking-System.docx`](./docs/Core-Features-and-Requirements-of-Parking-System.docx) and architectural audit findings are documented in [`docs/audit/codebase-audit-2026-12-30.md`](./docs/audit/codebase-audit-2026-12-30.md).

---

## Complete Feature Matrix (11/11 Core & Optional Modules)

1. **User Authentication & Recovery**: Role-based login (`admin`, `attendant`, `customer`), registration, bcrypt password hashing, server-side PHP sessions, and self-service Password Recovery (`/forgot-password`) with single-use expiring tokens.
2. **Customer / Driver Management**: Admin user directory with search, role filtering, profile editing, account creation, deletion protection against active sessions, and driver self-service account management.
3. **Allowed Vehicle & Bay Types CRUD**: Full admin Create/Update/Delete management of allowed campus vehicle classifications, drop-off grace periods, overstay thresholds, and bay multipliers with foreign-key deletion protection.
4. **Grace-Period & Dynamic Rate Calculation**: Server-authoritative Philippine Peso (`₱`) billing supporting free drop-off grace windows, base + hourly rounding, daily caps, bay multipliers, BCP Sticker discounts (`50%` motor vehicles / `100%` free bicycles & e-bikes), and VIP exemptions.
5. **Payments, Manual Adjustments & Official Receipts**: Cash, GCash, and Maya settlement recording, admin-only audited manual fee adjustments (with mandatory audit reason), unique `OR-YYYYMMDD-XXXX` Official Receipt generation, and print-ready receipt modal (`@media print`).
6. **Vehicle Registration & Per-Vehicle History**: Full vehicle Create/Edit/Delete with LTO plate normalization and per-vehicle historical session drawer.
7. **Live Campus Bay Allocation & Auto-Assign**: 30 seeded campus bays (`B-01..04`, `M-01..10`, `T-01..03`, `C-01..08`, `S-01..02`, `VIP-01..02`, `PWD-01`), transactional `FOR UPDATE` nearest-bay Auto-Assign on Time-In, live duration/fee estimates, and admin Add Bay + status controls (`available`, `reserved`, `maintenance`).
8. **Offline-Capable PWA & Gate Sync Queue**: Web App Manifest (`public/manifest.webmanifest`), static asset Service Worker (`public/sw.js`), and idempotent `clientRequestId` offline check-in queue that auto-flushes when campus Wi-Fi reconnects.
9. **Reporting, Analytics & CSV Export**: Daily, Weekly, and Monthly revenue & occupancy breakdowns, per-zone utilization charts, and one-click CSV ledger export + printable executive reports.
10. **Live Overstay & Capacity Notifications**: Real-time `NotificationBell` polling for active vehicles exceeding their category's overstay threshold and zones nearing `>= 80%` capacity.
11. **Sidebar App Shell, Tablet Mode & Barcode/QR Ticketing**: Viewport-locked (`h-dvh overflow-hidden`) **Light Cool-Slate Sidebar** with automatic tablet icon-rail collapse (`768px–1180px`), `Ctrl+K` Command Palette, Split-Pane Gate Desk, Registered Plate Auto-Complete, **Shift Cash Reconciliation** (`Cash / GCash / Maya / Exempt`), zero-dep **Code 128B Barcodes** + **ISO 18004 QR Codes** across Entry Claim Stubs, Official Receipts (A4 & 80mm thermal POS modes), Driver Digital Campus Passes, and dual-mode **USB Hardware Wedge + Tablet Camera Scanner**.
12. **Accessibility & Impeccable Institutional UI**: Self-hosted typography (`Red Hat Display`, `IBM Plex Sans`, `JetBrains Mono`), BCP Royal Navy & Gold palette (`DESIGN.md`), persistent Accessibility Preferences (Text Scale `100% / 112% / 124%`, High-Contrast mode, Reduced Motion), keyboard-first navigation, Skip-to-Main link, and `aria-live` announcements.

---

## Allowed Campus Vehicles & Parking Schedule

Tailored to **Bestlink College of the Philippines — Millionaire's Village Campus** residential subdivision access (heavy highway cargo trucks are excluded from campus premises):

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
- **Direct PHP API Health Check:** `http://127.0.0.1:8481/api/health.php`
- **MariaDB 11.4** initializes automatically from [`database/schema.sql`](./database/schema.sql) with 10 realistic PH campus accounts, 14 LTO-formatted vehicles, 30 bays, and 24 30-day sessions (including 1 active overstay demo).
- Override ports in `.env` via `PARKWISE_WEB_PORT` and `PARKWISE_API_PORT`.

### Option B: XAMPP Control Panel (Windows / Linux — BSIT Team Standard)

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`) and import [`database/schema.sql`](./database/schema.sql).
3. [`backend/config/db.php`](./backend/config/db.php) connects out-of-the-box to standard XAMPP defaults (`127.0.0.1`, port `3306`, database `parkwise_bcp`, user `root`, empty password) or loads your root `.env` / gitignored `backend/config/db.local.php`.
4. Run `npm install && npm run dev:api` and `npm run dev` (`http://127.0.0.1:5173`).

### Option C: LAMP, WAMP, Laragon, Laravel Herd, Laravel Sail, or DDEV

- **8 Local Runtime Guides:** [`docs/development/local-environments.md`](./docs/development/local-environments.md)
- **7 IDE / Editor Guides** (PhpStorm, NetBeans, Eclipse PDT, CodeLite, VS Code, Sublime Text, Notepad++): [`docs/development/ide-setup.md`](./docs/development/ide-setup.md)

### Option D: $0/month Free-Tier Cloud Deployment (TiDB Cloud + Render + Vercel / Netlify)

Deploy ParkWise live on the internet with zero paid subscriptions using **TiDB Cloud Serverless** (Singapore, `$0` spending cap), **Render Free Docker Web Service** (`render.yaml`), and **Vercel** (`vercel.json`) or **Netlify** (`netlify.toml`) same-origin `/api/*` proxy (keeping PHP session cookies 100% first-party across iPad Safari, Chrome, and Firefox). See [`docs/deployment/free-tier-cloud-deploy.md`](./docs/deployment/free-tier-cloud-deploy.md).

---

## Synthetic Demo Accounts

All seeded accounts in [`database/schema.sql`](./database/schema.sql) use synthetic Philippine campus identities (RA 10173 compliant) with bcrypt-hashed passwords:

| Role | Name | Email | Username | Password |
| --- | --- | --- | --- | --- |
| **Admin** | Engr. Roberto Mendoza | `admin@bcp.edu.ph` | `admin` | `Admin@123` |
| **Gate Attendant** | Mark Anthony Villanueva | `attendant@bcp.edu.ph` | `attendant` | `Attendant@123` |
| **Student Driver** | Paolo Santos (BSIT 2B) | `student.demo@bcp.edu.ph` | `student_demo` | `Student@123` |

---

## Verification & Quality Gates

```bash
npm run verify        # Full local Gate B1 (8 checks: secrets, <=500 LOC, php -l, tsc, eslint, unit + SQLite HTTP/RBAC, build)
npm run test:docker   # Ephemeral containerized MariaDB 11.4 + Apache PHP 8.3 HTTP/RBAC integration suite (37 assertions)
```

---

## Repository Structure

```text
parkwise/
├── AGENTS.md / CLAUDE.md / GEMINI.md   # Shared AI-Driven SE v4.0 contract & thin adapters
├── PRODUCT.md / DESIGN.md              # Impeccable product brief & visual design system
├── .specify/memory/constitution.md     # Project constitution & six-level controls
├── docs/                               # Client .docx spec, audit report, ADRs (001–006), dev guides, demo media
├── specs/                              # Spec-driven delivery packages (Specs 001–003)
├── database/schema.sql                 # Idempotent MySQL/MariaDB schema & 30-day PH campus seed data
├── backend/                            # Zero-dependency vanilla PHP 8+ PDO REST API & automated tests
├── src/                                # React 18 + TypeScript + Tailwind + shadcn/ui accessible frontend
├── public/                             # Official BCP seal, BCP MV campus hero photo, self-hosted fonts, PWA SW
├── docker/ & docker-compose.yml        # MariaDB 11.4 + PHP 8.3 Apache + Node 24/Caddy stack
├── scripts/                            # verify.sh, test-docker.sh, check-file-size.sh, dev.sh
└── legacy/                             # Read-only Sept–Dec 2024 historical snapshots
```

---

## License & Institutional Credits

© 2024–2026 **ParkWise Campus Parking System**. Built for **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** (BSIT *CCS1201/ADV02: Introduction to Human Computer Interaction* project for Rodney B. Bagay & team).  
Official campus aerial building photography courtesy of [Bestlink College of the Philippines (`bcp.edu.ph`)](https://bcp.edu.ph/about).
