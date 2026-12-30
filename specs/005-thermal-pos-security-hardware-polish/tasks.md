# Tasks — Spec 005

| ID | Scope | Status |
| --- | --- | --- |
| `T-501` | Remove unused deps, refresh `caniuse-lite`, create Spec 005/ADR-008, add `php_sessions`, `auth_rate_limits`, `bay_reservations` to schemas & update `render.yaml` | `DONE` |
| `T-502` | Harden PHP backend (`Asia/Manila`, DB sessions, rate limiting, `forgot_password` lockdown, admin reset, duplicate-park `409`, Time-Out `FOR UPDATE`, lost ticket `+₱50`, `reservations.php`) + automated tests | `DONE` |
| `T-503` | Build isolated print engine (`printSlip.ts`), ESC/POS builder (`escpos.ts` + unit tests), `sound.ts`, `PrinterSimulatorModal`, `ZReadingModal`, `HardwareTestDialog` | `DONE` |
| `T-504` | Upgrade `TicketModal`, `ReceiptModal`, `DigitalPassModal`, `GateScannerDialog` (camera switcher + image QR decode), `ParkingGrid` (30-min reserve), `GateTimeOutPanel` (Lost Ticket), `CustomerHistory` (pagination/CSV), `CustomerManagement` (admin reset), `VehicleFormDialog` | `DONE` |
| `T-505` | Harden `public/sw.js` (`v4` non-PII only), `auth.tsx` (logout cache purge + wake-up notice), `AccessibilityMenu` (sound mute), remove `<Sonner />`, enable strict `tsconfig.app.json` | `DONE` |
| `T-506` | Run Gate B1, Docker MariaDB, Impeccable 4-viewport, headless Chrome `Page.printToPDF` thermal proof, and programmatic `jsqr` round-trip proof | `DONE` |
| `T-507` | Seed additive tables to TiDB Cloud Singapore, commit & push `main`, verify live Render + Vercel production | `DONE` |
