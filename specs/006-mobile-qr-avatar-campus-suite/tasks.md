# Tasks — Spec 006

| ID | Scope | Status |
| --- | --- | --- |
| `T-601` | Spec 006 docs, ADR-009, additive `users.avatar_url`, `plate_watchlist`, `audit_logs` in schemas + idempotent `ALTER TABLE` in `seed-remote-db.php` | `DONE` |
| `T-602` | PHP backend: `validateAvatarDataUrl`, `audit_helper.php`, avatar fields in auth/customers/vehicles, `change_password.php`, `watchlist.php`, `public_occupancy.php`, `audit_logs.php`, sessions/slots hooks + automated tests | `DONE` |
| `T-603` | Frontend core: `avatar.ts` + unit tests, `UserAvatar.tsx`, `CodeGraphic.tsx` Mobile QR Zoom Lightbox + Wake Lock + Save PNG, `TicketModal`/`DigitalPassModal`/`ReceiptModal`, `ChangePasswordCard.tsx`, `CustomerProfile.tsx`, `AppShell.tsx`, `CustomerManagement.tsx` | `DONE` |
| `T-604` | Frontend campus suite (Options B–G): `ActiveParkingBanner.tsx`, `WatchlistManager.tsx` + `GateTimeInForm` alerts, `KioskDisplay.tsx` (`/kiosk`), `GateSignageModal.tsx`, `AuditLogPanel.tsx`, `PwaInstallBanner.tsx`, SW `parkwise-bcp-v5` | `DONE` |
| `T-605` | Full verification: `npm run verify`, `npm run test:docker`, Impeccable 4-viewport audit, headless Chrome mobile (`390x844`) QR zoom + avatar persistence + `/kiosk` proofs | `DONE` |
| `T-606` | Migrate live TiDB Cloud Singapore, commit & push `main`, deploy Vercel, verify live production | `DONE` |
