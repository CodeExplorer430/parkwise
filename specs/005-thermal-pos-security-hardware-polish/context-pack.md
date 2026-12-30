# Context Pack — Spec 005: Thermal POS Print Engine, Hardware Readiness, Security Hardening & Full Polish

- **Base Verified SHA:** `9c5f7a3` (`main`)
- **Live Cloud Targets:** Vercel (`https://parkwise-bcp.vercel.app`), Render (`https://parkwise-api-cyd2.onrender.com`), TiDB Cloud Singapore (`10607661455237367679`, `$0` cap)
- **Triggering Audit:** Full-stack P0–P3 audit + real-world print screenshot showing modal printing rendering the entire dark backdrop and dashboard page.
- **Core Deliverables:**
  1. Isolated hidden-iframe 58mm/80mm/A4 print engine (`src/lib/printSlip.ts`) + ESC/POS binary command builder (`src/lib/escpos.ts`) + interactive Virtual Thermal Printer Simulator (`PrinterSimulatorModal.tsx`) + Printable 80mm Shift Closing Z-Reading (`ZReadingModal.tsx`).
  2. Enhanced Camera/Image QR Scanner (`GateScannerDialog.tsx` device switcher + image decode + laser sweep) + `HardwareTestDialog.tsx` + Web Audio POS sound engine (`src/lib/sound.ts`) + spinners & micro-animations.
  3. P0/P1 backend hardening: `Asia/Manila` (`+08:00`) timezone parity, `forgot_password.php` production redaction + Admin Password Reset, `public/sw.js` PII cache fix, `auth_rate_limits` (`429`), duplicate-park `409` + Time-Out `FOR UPDATE`, `lostTicket` (`+₱50`) workflow, user-with-parked-vehicle delete guard (`409`), DB-backed Render sessions (`php_sessions`), and 30-min Bay Pre-Reservation (`bay_reservations` + `reservations.php`).
  4. P2 cleanup: strict TypeScript (`strictNullChecks`, `noImplicitAny`, `noUnusedLocals`), unused dep removal, updated `caniuse-lite`, `CustomerHistory` pagination/date filter/CSV, `VehicleFormDialog` extraction.
