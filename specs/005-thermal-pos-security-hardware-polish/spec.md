# Specification 005 — Thermal POS Print Engine, Hardware Readiness, Security & Full Polish

## Acceptance Criteria

1. **Zero-Bleed Isolated Printing & Virtual ESC/POS Simulator:** Printing Entry Claim Stubs, Official Receipts, Digital Passes, and Shift Z-Reading reports prints ONLY the clean monochrome/formatted slip (58mm thermal, 80mm thermal, or A4 office) with zero modal overlay, zero close button, and zero dashboard bleed-through — verified by headless Chrome `Page.printToPDF` visual inspection. Virtual Thermal Printer Simulator renders live 58mm/80mm/A4 roll preview, animated paper feed, ESC/POS raw byte inspector + `.bin` spool download, and optional WebSerial direct print.
2. **Hardware Readiness & QR Testing:** `GateScannerDialog` supports multi-camera switching, image-file QR decoding (`jsqr`), viewfinder laser animation, and audio feedback; `HardwareTestDialog` exercises camera, QR decode, USB wedge, virtual thermal/A4 printers, and sound effects.
3. **Production Security & Timezone Integrity:**
   - PHP and MySQL/MariaDB/TiDB run in `Asia/Manila` (`+08:00`).
   - `forgot_password.php` redacts `localResetCode` automatically when `PARKWISE_HIDE_LOCAL_RESET_CODE=true`, `PARKWISE_COOKIE_SECURE=true`, or `APP_ENV=production`; admins can reset passwords in `CustomerManagement`.
   - `public/sw.js` caches only public endpoints (`/api/types.php`, `/api/fees.php`, `/api/health.php`) and clears API caches on logout.
   - `login.php` and `forgot_password.php` enforce DB-backed rate limits (`HTTP 429`).
   - `POST /api/sessions.php` blocks duplicate active check-in (`HTTP 409 ALREADY_PARKED`) and auto-fulfills matching active reservations; `PUT /api/sessions.php` locks rows with `FOR UPDATE` and supports attendant-safe `lostTicket: true` (`+₱50`).
   - `customers.php` and `me.php` block deleting users with active parked sessions or deleting the last admin.
   - Optional PDO DB session handler (`DB_SESSIONS=true` in `render.yaml`) preserves sessions across Render free-tier restarts.
4. **30-Minute Bay Pre-Reservation & Ledger Upgrade:** Drivers reserve open bays for 30 minutes (`RES-YYYYMMDD-XXXX` + scannable QR/Code 128), auto-expiring lazily on `slots.php` & `reservations.php`; `CustomerHistory` supports pagination, date filter, CSV export, and active stub reprinting.
5. **Strict TypeScript & Zero Warnings:** `tsconfig.app.json` enables `strictNullChecks`, `noImplicitAny`, `noUnusedLocals`, and `noFallthroughCasesInSwitch`; `npm run verify`, `npm run test:docker`, Impeccable 4-viewport audits, headless PDF/QR checks, and live cloud verification all pass cleanly.
