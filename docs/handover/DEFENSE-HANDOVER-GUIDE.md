# ParkWise (BCP) — Defense & Client Handover Guide

Prepared for **Rodney B. Bagay** & BSIT Groupmates — *Bestlink College of the Philippines (BCP) — Millionaire's Village Campus* (*CCS1201/ADV02: Introduction to Human Computer Interaction*).

---

## 1. Pre-Defense Checklist (15 Minutes Before Demo)

1. **Wake the Cloud Stack (if using Live Internet):**
   - Open `https://parkwise-api-cyd2.onrender.com/api/health.php` and wait until `{"status":"ok","driver":"mysql"}` appears (~25 seconds on cold start).
   - Open `https://parkwise-bcp.vercel.app` (Main Portal) and `https://parkwise-bcp.vercel.app/kiosk` (Guardhouse TV Display) in two browser tabs.
2. **Offline Fallback (If Campus Wi-Fi Drops — Recommended Backup!):**
   - **Docker Option (Fastest):** Run `docker compose up -d --build` → open `http://127.0.0.1:8480` and `http://127.0.0.1:8480/kiosk`.
   - **XAMPP Option (Windows Laptops):**
     1. Start **Apache** and **MySQL** in XAMPP Control Panel.
     2. Import `database/schema.sql` in `http://localhost/phpmyadmin`.
     3. Run `npm run dev:api` (or place `backend/` under `C:\xampp\htdocs\parkwise-api`) and `npm run dev` → open `http://127.0.0.1:5173`.
3. **Optional Clean Reset Before Panelists Arrive:**
   - Local Docker: `bash scripts/reset-demo.sh --docker --confirm`
   - Backup before wiping: `bash scripts/backup-tidb.sh --docker` (or `--out backups/` for TiDB Cloud).

---

## 2. Demo Role Credentials (Synthetic RA 10173-Safe Data)

| Role | Email | Username | Password | Demonstrates |
| --- | --- | --- | --- | --- |
| **Campus Admin** | `admin@bcp.edu.ph` | `admin` | `Admin@123` | Analytics, Z-Reading, Dynamic Zones & Bulk Bays, Tariffs, Watchlist, Audit Logs |
| **Gate Attendant** | `attendant@bcp.edu.ph` | `attendant` | `Attendant@123` | Split-Pane Gate Desk, Auto-Assign, QR/Barcode Scan, `58mm`/`80mm` Thermal Stubs & Receipts |
| **BSIT Driver** | `student.demo@bcp.edu.ph` | `student_demo` | `Student@123` | RA 10173 Private Live Bays, 30-Min Bay Hold, Digital Pass, Mobile Zoom QR + Wake Lock, Profile Photo |

---

## 3. Suggested 5-Minute Live Defense Script

1. **0:00 – 0:45 | Institutional Context & Public Access**
   - Show the **Landing Page** (official BCP Millionaire's Village Campus hero, live database-driven tariffs for all 5 allowed vehicle categories: Bicycle/E-Bike, Motorcycle, Tricycle/E-Trike, Car/SUV, and School Service Van).
   - Switch tab to **`/kiosk`** (Guardhouse TV Occupancy Board — zero login, zero PII, PHT live clock, 15s auto-refresh).
2. **0:45 – 2:00 | Gate Attendant Operations & Hardware Suite**
   - Sign in as **Gate Attendant** (`attendant@bcp.edu.ph`).
   - Open topbar **Hardware Diagnostics** to show USB barcode scanner test, camera probe, and WebAudio/printer checks (staff-only!).
   - Perform **Gate Time-In** (auto-assigns nearest compatible bay), open the **QR/Code 128B Entry Claim Stub**, click **Virtual ESC/POS Thermal Simulator** (`58mm`/`80mm`), and explain isolated zero-bleed thermal printing.
   - Perform **Time-Out** via plate/ticket lookup (choose `Cash / GCash / Maya`, show optional `+₱50` Lost Claim Stub toggle) → issue Official Receipt.
3. **2:00 – 3:15 | Driver Mobile UX, Privacy & Accessibility**
   - Sign in as **BSIT Driver** (`student.demo@bcp.edu.ph`) on phone or mobile DevTools (`390×844`).
   - Point out **Role-Based Onboarding Tour** (re-playable via topbar `?` Help button) and **Accessibility Toolbar** (High Contrast, Large/XL Text, Reduced Motion).
   - Show **Live Bays**: other drivers' plates are scrubbed to `null` (RA 10173 Data Privacy compliance).
   - Open **My Vehicles → Digital Pass → Zoom QR** (full-screen scannable QR with Screen Wake Lock) and **My Profile** (256×256 avatar upload).
4. **3:15 – 4:30 | Admin Dynamic Configurability & Analytics**
   - Sign in as **Campus Admin** (`admin@bcp.edu.ph`).
   - Open **Types & Rates → Dynamic Campus Parking Zones**: show how Admins can create new zones, assign allowed vehicle classes, toggle VIP-only access, and update campus operational settings (reservation hold mins, lost-stub fee, kiosk low threshold, optional boom-barrier webhook).
   - Open **Live Bays → Add Bay(s) → Bulk Generate Row**: show creating a row of bays (`EV-01`..`EV-05`) in one atomic click, and **Configure Bay** to rename/move/delete unused bays.
   - Return to **Reports & Cash**: show Daily/Weekly/Monthly PHT analytics, Cash/GCash/Maya Z-Reading, CSV export, and Immutable Audit Trail.
5. **4:30 – 5:00 | Architecture & Quality Proof**
   - Mention the `$0/month` portable architecture (Vercel + Render + TiDB Cloud Serverless, plus zero-cost XAMPP/Docker parity), **120+ automated tests** (Frontend Unit + PHP Unit + SQLite/MariaDB HTTP/RBAC + Playwright Browser E2E), and hand panelists the printable PDF [`docs/user-manual/ParkWise-BCP-User-Manual.pdf`](../user-manual/ParkWise-BCP-User-Manual.pdf).

---

## 4. Optional Production Integration Environment Variables (Zero Cost When Unset)

| Env Variable | Purpose | Default When Unset |
| --- | --- | --- |
| `RESEND_API_KEY` + `MAIL_FROM` | Send real password-recovery emails via Resend API | `$0` local/admin-assisted recovery mode |
| `SMTP_ENABLED=true` | Use server native PHP `mail()` relay | Disabled |
| `PAYMONGO_WEBHOOK_SECRET` | Enable HMAC-SHA256 verified GCash/Maya auto-settlement at `/api/payment_webhook.php` | Returns `503` (manual tender mode active) |
| `barrierWebhookUrl` *(Admin UI)* | Fire non-blocking JSON event (`gate.entry` / `gate.exit`) to local campus boom-barrier relay | Disabled (manual gate) |
