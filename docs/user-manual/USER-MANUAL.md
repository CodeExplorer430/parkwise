# ParkWise — User Manual & Campus Operations Guide

**Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**  
*Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, Quezon City*

- **Live Campus Portal:** `https://parkwise-bcp.vercel.app`
- **Guardhouse Live Kiosk Board (No Login):** `https://parkwise-bcp.vercel.app/kiosk`
- **Time Zone Standard:** Philippine Standard Time (`Asia/Manila`, UTC+8)
- **Currency Standard:** Philippine Peso (`₱`, PHP)

---

## 1. Quick Start & Demo Accounts

Open **`https://parkwise-bcp.vercel.app/login`** (or `http://127.0.0.1:8480/login` when running locally via Docker Compose).  
*(Note: On the `$0/month` Render free tier, the first login after 15 minutes of inactivity automatically wakes the backend server in ~20–30 seconds.)*

| Role | Demo Email / Username | Demo Password | Primary Workspace |
| --- | --- | --- | --- |
| **Campus Administrator** | `admin@bcp.edu.ph` / `admin` | `Admin@123` | `/admin` (Analytics, Watchlist, Audit, Users, Gate) |
| **Main Gate Attendant** | `attendant@bcp.edu.ph` / `attendant` | `Attendant@123` | `/dashboard` (Split-Pane Gate Desk & Bays) |
| **Campus Driver (Student/Faculty)** | `student.demo@bcp.edu.ph` / `student_demo` | `Student@123` | `/dashboard` (Live Bays, Digital Pass, Receipts) |

> **First-Time Role Walkthrough:** On your first login, ParkWise opens a tailored step-by-step **Onboarding Walkthrough** for your role. Replay it anytime by clicking the **`?` Help** icon in the top bar.

---

## 2. Campus Driver Guide (Students & Faculty)

### 2.1 Creating an Account & Setting Your Campus ID Photo
1. Click **Register Campus Vehicle** on the landing page (`/signup`) and fill in your BCP email, password (minimum 8 characters), and Course/Department (e.g., `BSIT 2B`).
2. After signing in, open **My Profile** from the left sidebar:
   - Click **Upload Photo** or **Take Photo** (mobile front camera) to set your profile photo. ParkWise automatically center-crops and compresses it to a crisp `256×256` avatar shown in your sidebar and on your **Digital BCP Parking Pass**.
   - Click **Edit Profile** to update your contact number, course/office, or address.
   - Use the **Change Password** card below your profile anytime to update your password safely.

### 2.2 Registering Vehicles & Getting Your Digital BCP Parking Pass
1. Open **My Vehicles & Pass** and click **Register Vehicle**.
2. Enter your LTO plate number (or campus e-bike tag), vehicle category, brand, model, and color.
   - Self-registered vehicles start under the **Guest** category. Once you purchase an official BCP Campus Parking Sticker at the Campus Security Office, staff activate your **With BCP Sticker** (`50%–100%` discount) on your vehicle record.
3. Click **QR Pass** on any registered vehicle to open your **Digital BCP Parking Pass** showing your profile photo, plate, QR code, and Code 128B barcode.
   - Tap the QR code (or click **Zoom QR (Mobile)**) to open a full-screen pure black-on-white QR view with **Screen Wake Lock** (keeps your phone screen awake in the gate queue) and **Save QR PNG**.

### 2.3 Reserving a Bay (30-Minute Hold)
1. Open **Live Bays** to view open green bays across campus zones (other drivers' plates remain private under RA 10173).
2. Click an available bay compatible with your vehicle type, tap your vehicle's plate pill (or type your plate), and click **Hold 30m**.
3. Arrive at the Main Gate within 30 minutes — when the attendant checks in your plate, ParkWise automatically claims your reserved bay. Unused holds expire cleanly after 30 minutes.

### 2.4 Tracking Active Stays, Exit QR & Receipts
- Whenever your vehicle is parked on campus, a **Currently Parked** card pins to the top of your dashboard with your Bay code, live stay duration, estimated `₱` fee, and a 1-tap **Show Exit QR** button.
- Check the **Bell icon** in the top bar for personal overstay warnings and recent gate check-in/out history.
- Open **My Receipts** to filter past trips by plate, reference number, or date, download CSV history, or click **Receipt → Print / Save PDF**.
- Tap the **Install ParkWise App** banner on Android/Chrome (or Safari **Share → Add to Home Screen** on iOS) to launch ParkWise like a native campus app.

---

## 3. Main Gate Attendant Guide

### 3.1 Pre-Shift Hardware Readiness Check
Before peak arrival hours, click **Hardware** in the top bar to run the **Hardware Diagnostics & Self-Test**:
- Test your **USB HID Barcode/QR Wedge** (scan any test card), **Webcam/Tablet Camera**, **POS Speaker Chimes**, and **80mm Thermal / A4 Print Spooler**.
- Mute or unmute POS sound effects anytime inside the **Accessibility** menu.

### 3.2 Processing Vehicle Entry (Gate Time-In)
1. On **Gate Desk** (left pane), choose the **Entry Pass Category** (`Guest`, `BCP Sticker`, or `VIP Pass`).
2. Scan the driver's **Digital BCP Pass QR** (via USB wedge or topbar **Scan** button) or type the first 2–3 characters of the plate — registered vehicles auto-fill vehicle class, sticker number, and owner name.
3. **Security Watchlist Alerts:** If a plate is flagged (`Notice` / `Warning`), an alert banner and chime fire automatically. If a plate is **`Blocked`**, entry is halted and requires a Campus Administrator to authorize an audited override.
4. Keep **Auto-Assign Nearest Bay** enabled to automatically lock the next physically compatible bay (or auto-claim the driver's 30-minute reservation). If a vehicle's zone is full (`409`), switch off Auto-Assign only if a safe alternate bay is physically suitable.
5. Click **Confirm Gate Time-In** → click **Stub** to print an isolated **58mm**, **80mm**, or **A4** Claim Stub (or click **Simulate** to preview the Virtual ESC/POS Thermal Printer and raw ESC/POS bytes).

### 3.3 Processing Vehicle Exit (Gate Time-Out & Receipts)
1. Scan the driver's Entry Claim Stub QR/barcode (USB wedge, Camera Scan, or **Decode QR from Image**), or search by Plate / Reference # / Sticker # in the right pane.
2. Select the driver's settlement tender (**Cash**, **GCash**, or **Maya**).
3. If the driver misplaced their physical claim stub, toggle **Lost Entry Claim Stub (+₱50)** — the displayed **Est. Total** updates immediately before settlement.
4. Click **Time-Out & Receipt** — ParkWise locks the session transactionally, computes the Philippine Peso fee in Asia/Manila PHT, frees the bay, and opens the printable **Official Campus Parking Receipt (`OR-YYYYMMDD-XXXX`)**.
5. *Shortcut:* You can also settle directly from **Live Bays** by clicking an occupied bay, selecting the tender (`Cash / GCash / Maya`), and clicking **Process Time-Out & Issue Receipt**.

### 3.4 Offline Queue & Guardhouse Kiosk
- If campus Wi-Fi drops, Gate Time-In entries save safely to the browser's offline queue (`Offline` badge appears) and auto-sync with idempotent `clientRequestId` deduplication once internet reconnects.
- Click **Kiosk Display** in the sidebar to open `/kiosk` on a second monitor or guardhouse TV.

---

## 4. Campus Administrator Guide

### 4.1 Executive Analytics, Shift Cash Reconciliation & Z-Reading
1. Open **Reports & Cash** (`/admin?view=analytics`) and switch between **Daily**, **Weekly**, and **Monthly** periods (anchored strictly to `00:00:00` Asia/Manila calendar boundaries).
2. Inspect exact tender totals (**Cash Drawer**, **GCash**, **Maya**, **Exempt Passes**, and **Admin Adjustments**).
3. Click **Z-Reading (80mm)** to simulate or print a signed shift closing tape, **Gate Poster (A4)** to print official campus rate signage with a portal QR code, or **Export CSV** for accounting.

### 4.2 Security Watchlist & Immutable Audit Trail
- Open **Security Watchlist** to flag plates as `Notice`, `Warning`, or `Blocked`, clear resolved flags, or delete entries.
- Only Administrators can apply manual fee adjustments (with mandatory audit reason) or authorize a **Blocked Watchlist Override** on Gate Time-In.
- Every sensitive action (adjustments, lost-ticket penalties, watchlist overrides, maintenance locks, password resets) is recorded in the **Security & Operations Audit Trail** at the bottom of **Reports & Cash** with one-click **Export Audit CSV**.

### 4.3 Tariffs, Bay Inventory & User Directory
- **Types & Rates:** Edit allowed vehicle categories, free drop-off grace windows, overstay thresholds, base/hourly rates, daily caps, sticker discounts, and bay multipliers. Updates apply live across the Landing Page, Gate Desk, and Gate Poster.
- **Live Bays:** Add new bays (`+ Add Bay`) or toggle bays between `Available`, `Reserved`, and `Maintenance` (resetting a reserved bay automatically cancels its active reservation).
- **Users & Staff:** Create Attendant/Admin accounts, edit roles, inspect vehicle counts and cumulative `₱` spend, or issue an **Admin Password Reset** when a user forgets their password in production.

---

## 5. Hardware Setup & Troubleshooting FAQ

| Issue | Solution |
| --- | --- |
| **Print dialog previously printed the whole dashboard** | Fixed in Spec 005 via isolated hidden-iframe printing. Always click **Print Stub / Print Receipt** inside the modal (not browser `Ctrl+P`). Select `58mm` or `80mm` for thermal POS printers, disable browser "Headers and footers", and set Margins to **None**. |
| **Camera QR Scanner asks for permission or shows black video** | Ensure you are on `https://` (or `http://127.0.0.1`). Click the browser lock icon → **Allow Camera**. On phones/tablets with multiple lenses, pick the rear lens from the camera dropdown, or use **Decode QR from Image** to upload a photo. |
| **First login on `parkwise-bcp.vercel.app` takes ~20 seconds** | Normal Render Free Tier cold-start wake behavior after 15 minutes of inactivity. Subsequent requests respond in `< 200ms`. |
| **Local XAMPP / Docker DB reset** | In Docker: `docker compose down -v && docker compose up -d --build`. In XAMPP: re-import `database/schema.sql` via phpMyAdmin. |
