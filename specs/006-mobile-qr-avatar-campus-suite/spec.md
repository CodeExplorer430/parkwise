# Specification 006 — Mobile QR Zoom Lightbox, Universal Profile Photo Upload & Campus Feature Suite

## Requirements

1. **Mobile Full-Screen QR Zoom Lightbox:** Tap any QR code (Entry Stub, Digital Parking Pass, Official Receipt) or click **Zoom QR** to open a pure `#000000`-on-`#FFFFFF` full-screen scanner view (`min(82vw, 360px)`, quiet zone `margin: 2`) with Screen Wake Lock (`navigator.wakeLock`) and 1-tap **Save QR PNG**.
2. **Universal Profile Photo Upload:** Client-side Canvas center-crop + compression (`256x256` WebP/JPEG, `<= 120 KB`), strict PHP binary validation (`getimagesizefromstring()`, `<= 150 KB`, JPEG/PNG/WebP only), stored in `users.avatar_url MEDIUMTEXT NULL`. Shown in My Profile, Sidebar Footer, Admin User Directory, and Digital BCP Parking Pass.
3. **Option A — Self-Service Change Password:** Authenticated `PUT /api/auth/change_password.php` verifying current password and updating bcrypt hash.
4. **Option B — Driver Live "Currently Parked" Card:** Live mobile status hero on `/dashboard` showing active bay, ticking stay timer, estimated ₱ fee, overstay indicator, and 1-tap Full-Screen Exit QR.
5. **Option C — Campus Security Plate Watchlist:** `plate_watchlist` table + `watchlist.php` CRUD + instant Gate Time-In alert banner & chime (`blocked` plates require Admin override).
6. **Option D — Guardhouse Live Occupancy Kiosk (`/kiosk`):** Public zero-PII `public_occupancy.php` + full-screen 15s auto-refreshing bay availability board with Manila PHT clock.
7. **Option E — Printable A4 Campus Gate Signage:** Isolated A4 print sheet showing BCP rates, allowed vehicles, and scannable portal QR.
8. **Option F — Security & Operations Audit Trail:** `audit_logs` table + `audit_logs.php` + CSV-exportable log panel inside Reports & Audit.
9. **Option G — Mobile PWA Install Banner:** Subtle dismissible Android/Chrome `beforeinstallprompt` + iOS Safari install helper.
