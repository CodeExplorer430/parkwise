# ParkWise (BCP) — Codebase Security, RBAC & Architecture Audit v2

- **Audit Date:** 2026-12-30
- **Baseline Commit Audited:** `041a8bf` (Post-Spec 007)
- **Remediation Spec:** `008-rbac-onboarding-hardening-docs-pack`
- **Live Stack:** Vercel Hobby (`parkwise-bcp.vercel.app`) + Render Free Docker (`parkwise-api-cyd2.onrender.com`) + TiDB Cloud Serverless Singapore (`$0` cap)

## 1. Executive Summary

Following the delivery of Specs 001–007, a line-by-line review of all **16 PHP REST endpoints**, **45+ React components**, **12 database tables**, deployment configs (`vercel.json`, `render.yaml`, `Caddyfile`), and npm dependency graph identified **18 actionable findings** across Role-Based Access Control (RBAC), RA 10173 privacy, API rate limiting, HTTP security headers, bundle splitting, dead-code removal, and SQL query scalability. All 18 findings were remediated in Spec 008.

---

## 2. Role-Based Access Control (RBAC) & Privacy Findings (`RBAC-01..10`)

| ID | Severity | Finding | Remediation Applied |
| --- | --- | --- | --- |
| `RBAC-01` | High | Topbar **Hardware** diagnostics button & dialog visible to `customer` Drivers. | Gated behind `isStaff` (`admin`/`attendant`) in `AppShell.tsx`. |
| `RBAC-02` | High | `58mm`/`80mm` thermal toggles & Virtual ESC/POS Simulator exposed to Drivers in Ticket, Receipt, and Digital Pass modals. | Restricted thermal controls & `PrinterSimulatorModal` to `isStaff`; Drivers receive clean Mobile QR Zoom + A4 Print/PDF. |
| `RBAC-03` | Critical | `GET /api/slots.php` returned other drivers' plates, names, ref numbers, fees, and reservations to `customer` logins (RA 10173 privacy risk). | Server-side scrub in `slots.php`: Drivers only receive details for their own `vehicle_id` / `user_id`; other bays display anonymously. |
| `RBAC-04` | High | `vehicles.php` allowed `customer` users to self-select `passCategory = 'sticker'` and grant themselves 50%–100% discounts. | Enforced staff-only activation of `sticker` and `vip` discounts in `vehicles.php` (`403`) & `VehicleFormDialog.tsx`. |
| `RBAC-05` | Medium | `reservations.php` allowed a Driver to reserve a bay using a plate registered to another campus account. | Blocked with `403 FORBIDDEN`; added own-vehicle quick-pick pills in `SlotDetailDialog.tsx`. |
| `RBAC-06` | Low | Sidebar **Kiosk Display** link restricted to `admin` only (omitting Gate Attendants); Driver history copy referenced thermal stubs & UTC filename dates. | Exposed Kiosk link to `isStaff`; updated Driver history subtitle & `getManilaDateIso()` CSV date. |
| `RBAC-07` | Medium | `<NotificationBell />` hidden from Drivers even though `notifications.php` serves personal overstay alerts. | Enabled `<NotificationBell />` for all roles with role-tailored headers. |
| `RBAC-08` | High | `DELETE /api/vehicles.php` allowed deleting a vehicle while currently parked or reserved. | Blocked with `409 ACTIVE_SESSION_BLOCK` / `409 ACTIVE_RESERVATION_BLOCK`. |
| `RBAC-09` | High | Gate Attendants could delete any student/VIP vehicle via `DELETE /api/vehicles.php`. | Restricted non-owned vehicle deletion to `admin` only (`403` server + hide UI delete icon). |
| `RBAC-10` | Medium | Gate Attendant staff accounts could self-delete via `DELETE /api/auth/me.php`; Driver `Ctrl+K` placeholder mentioned gate scanning. | Restricted self-delete strictly to `role === 'customer'`; tailored `CommandPalette.tsx` placeholder per role. |

---

## 3. Security, Performance & Technical Debt Findings (`S-01..03`, `R-01..03`, `P-01..02`)

| ID | Severity | Finding | Remediation Applied |
| --- | --- | --- | --- |
| `S-01` | High | `reset_password.php` & `signup.php` lacked DB rate limiting. | Added `enforceRateLimit()` (`5/10m` reset, `10/10m` signup) + automated `429` test. |
| `S-02` | Medium | Missing `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and API `Cache-Control: no-store`. | Added security headers across `vercel.json`, `docker/Caddyfile`, and `backend/config/bootstrap.php`. |
| `S-03` | High | `npm audit` reported 27 total vulnerabilities (`15` prod, `12` dev). | Removed 26 unused packages + ran safe `npm audit fix` (reduced to non-breaking transitive residuals: `react-router-dom@6` SSR-only advisory and dev-only `esbuild`/`vite` 5; tracked as documented trade-off vs breaking v7/v8 migration). |
| `R-01` | Medium | No React `ErrorBoundary` around application routes. | Added BCP-branded `ErrorBoundary.tsx` wrapping `App.tsx`. |
| `R-02` | Medium | `AdminDashboard` (`410 kB` Recharts) eagerly bundled on Landing Page & Mobile Driver Portal. | Converted `Dashboard`, `AdminDashboard`, and `KioskDisplay` to `React.lazy()` + `<Suspense>`. |
| `R-03` | Medium | 29 unused shadcn UI files & 26 unused npm packages bloated builds and attack surface. | Pruned all 29 unused `src/components/ui/*.tsx` files and uninstalled 33 packages. |
| `P-01` | Medium | `analytics.php` scanned entire `parking_sessions` table into PHP memory on every request. | Replaced with lightweight SQL aggregates + period-bounded `WHERE` session fetch. |
| `P-02` | Low | Missing composite indexes on `parking_sessions(status, exit_time)` and `(plate_number, status)`. | Added composite indexes in `database/schema.sql`. |

---

## 4. Documented Trade-Offs & Deferred Future Phase Items

- **Major-Version Framework Upgrades (`react-router-dom@7`, `vite@8`, `tailwindcss@4`):** Intentionally deferred to avoid breaking router/bundler regressions during project handover; all runtime-exploitable vulnerabilities are mitigated (ParkWise is a static client-side SPA with zero SSR and no public dev server exposure).
- **Email/SMS Delivery (Resend/SMTP/Semaphore), Live Payment Webhooks (PayMongo/Xendit), ALPR Cameras & Boom Barrier Relays:** Intentionally excluded to maintain `$0/month` zero-subscription campus operation and avoid institutional BIR/DTI merchant KYC or physical hardware procurement.
