# Specification — 003: Full 11-Module Campus Parking System & Impeccable UI/UX

- **Spec ID:** `003-audit-full-features-impeccable-ui`
- **State:** `IN_IMPLEMENTATION`

## Requirements (Traceable to `Core-Features-and-Requirements-of-Parking-System.docx`)

- **REQ-301 (Password Recovery):** Single-use SHA-256 hashed 15-min reset tokens (`password_reset_tokens`), `forgot_password.php`, `reset_password.php`, and `/forgot-password` UI working offline on XAMPP/Docker.
- **REQ-302 (Customer Management CRUD):** Admin `customers.php` (`GET/POST/PUT/DELETE`) + `CustomerManagement.tsx` with customer history/vehicle visibility + self-service account deletion on `DELETE /api/auth/me.php`.
- **REQ-303 (Types CRUD & Realistic BCP Campus Vehicles):** Full Admin Create/Edit/Delete UI in `TypesManagement.tsx` + realistic allowed BCP Millionaire's Village Campus vehicle types (`bicycle_ebike`, `motorcycle`, `tricycle_etrike`, `car_suv`, `van_service`).
- **REQ-304 (Duration & Grace-Period Rates):** Configurable `grace_minutes` per vehicle type (`<= grace_minutes` bills `₱0.00`), `overstay_threshold_minutes`, and live ticking elapsed durations.
- **REQ-305 (Manual Fee Adjustments & Official Receipts):** Payment methods (`cash`, `gcash`, `maya`, `exempt`), Admin-only `manualAdjustment` + mandatory `adjustmentReason`, unique `OR-YYYYMMDD-XXXX` receipt numbers, and printable `ReceiptModal.tsx`.
- **REQ-306 (Vehicle Edit & Per-Vehicle History):** `PUT /api/vehicles.php`, accessible `AlertDialog` delete confirmation, and per-plate history viewer.
- **REQ-307 (Auto-Assign Bay & Admin Add Bay):** `autoAssign: true` with `FOR UPDATE` locking on MySQL/MariaDB + Admin Add Bay modal in `ParkingGrid.tsx`.
- **REQ-308 (Offline PWA & Sync Queue):** `public/sw.js`, `manifest.webmanifest`, `offlineQueue.ts` with idempotent `clientRequestId` and automatic reconnect sync.
- **REQ-309 (Daily/Weekly/Monthly Reports & CSV Export):** Period-aware `analytics.php`, per-zone occupancy breakdown, CSV export, and print summary.
- **REQ-310 (Live Notifications & Overstay Alerts):** `notifications.php` + Navbar `NotificationBell.tsx` for overstaying vehicles (`> overstay_threshold_minutes`), near-full zones (`>= 85%`), and recent gate events.
- **REQ-311 (Impeccable UI/UX, Accessibility & Showcase):** Zero AI-slop (`PRODUCT.md`, `DESIGN.md`), self-hosted fonts, official BCP MV Campus hero (`bcp-mv-campus-hero.jpg`), WCAG 2.2 AA + Accessibility Preferences toolbar, institutional footer & copyright, Chrome screenshots + demo GIF in `README.md`, and GitHub About/topics update.
