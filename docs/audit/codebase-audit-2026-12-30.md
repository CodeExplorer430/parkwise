# Codebase, Requirements & Impeccable Design Audit Report — ParkWise (BCP)

- **Audit Date:** 2026-12-30 (Asia/Manila)
- **Audited Baseline SHA:** `1d28391` (`main`)
- **Requirements Authority:** `docs/Core-Features-and-Requirements-of-Parking-System.docx` + `legacy/` student handover modules
- **Design & Accessibility Authority:** Impeccable Design Standards (`craft-floor.md`, `critique-rubric.md`, `audit.md`) & WCAG 2.2 Level AA

## 1. Executive Summary

The consolidated `parkwise` baseline (`1d28391`) delivered a clean vanilla PHP 8+ PDO + MariaDB 11.4 + React/TypeScript foundation with Docker and cross-IDE portability, passing 38/38 automated API/RBAC tests. However, auditing the codebase against `Core-Features-and-Requirements-of-Parking-System.docx` and Impeccable's craft rubric identified **11 functional/module gaps**, **6 UI/UX & accessibility defects (including 1 P0 keyboard defect)**, and **3 realism/data/operational debt items**.

## 2. Requirements Coverage & Feature Gap Analysis

| Module (`.docx`) | Baseline Status | Gap Classification | Remediation (Spec 003) |
| --- | --- | --- | --- |
| 1. Auth & Role Mgmt | Login, Signup, 3 roles done | **Missing Password Recovery (P1)** | Add `password_reset_tokens`, `forgot_password.php`, `reset_password.php`, and `/forgot-password` UI |
| 2. Customer Mgmt | Self-profile & history only | **Missing Admin Customer CRUD & self-delete (P1)** | Add `customers.php` API + `CustomerManagement.tsx` + self-delete confirmation |
| 3. Types Mgmt | Backend CRUD exists; UI read-only; unrealistic `6plus_wheels` trucks | **Missing Types CRUD UI & unrealistic vehicle taxonomy (P1)** | Add Admin CRUD modals in `TypesManagement.tsx`; align to 5 realistic BCP campus vehicle classes (`bicycle_ebike`, `motorcycle`, `tricycle_etrike`, `car_suv`, `van_service`) |
| 4. Duration Mgmt | Flat base+hourly; no grace period | **Missing configurable free grace period & live ticking display (P1)** | Add `grace_minutes` in DB & `fee_calculator.php` + live elapsed UI timer |
| 5. Parking Fee Mgmt | Auto calc + rate editor | **Missing manual adjustments/discounts, payment methods & printable receipts (P1)** | Add `receipt_number`, `payment_method`, `manual_adjustment`, `adjustment_reason` + `ReceiptModal.tsx` |
| 6. Vehicle Mgmt | Register & Delete | **Missing Vehicle Edit & Per-Vehicle History drill-down (P2)** | Add `PUT /api/vehicles.php`, Edit dialog, and Per-Vehicle History modal |
| 7. Parking Slot Mgmt | Manual bay select & status toggle | **Missing Auto-Assign Best Bay & Admin Add Bay UI (P1)** | Add `autoAssign` in `sessions.php` + `GateTimeInForm.tsx` + Add Bay dialog in `ParkingGrid.tsx` |
| 8. Offline Capability (Optional) | Not implemented | **Missing Service Worker & offline sync queue (P2)** | Add `public/sw.js`, `manifest.webmanifest`, `offlineQueue.ts` with idempotent `clientRequestId` |
| 9. Reporting & Analytics (Optional) | 7-day chart only | **Missing Daily/Weekly/Monthly reports, per-zone occupancy & CSV export (P1)** | Extend `analytics.php` (`?period=`) + `ReportsExportPanel.tsx` with CSV download & print |
| 10. Notifications & Alerts (Optional) | Transient toasts only | **Missing live Overstay Alerts & Near-Full Zone warnings (P1)** | Add `notifications.php` + `NotificationBell.tsx` |
| 11. Admin Dashboard | Partial management views | **Missing full system management & high tab density (P1)** | Redesign into low-cognitive-load `WorkspaceShell` + full admin modules |

## 3. Impeccable AI-Slop, UX & Accessibility Audit

- **P0 — Non-button clickable bay cards & native `window.confirm()`:** `ParkingGrid.tsx` wrapped `<Card role="button">` inside `<DialogTrigger>` without native `<button>` keyboard activation; `VehicleRegistration.tsx` used blocking browser `window.confirm()`. Fixed via native `<button>` elements and accessible shadcn `AlertDialog`.
- **P1 — Banned kicker pill & generic 3-card SaaS hero on `Index.tsx`:** Violated Impeccable's craft floor (`<Badge>` kicker above `<h1>`, 3 equal icon+heading+text boxes, generic gradient wash without real campus photography). Replaced with official BCP Millionaire's Village Campus architectural hero photo, asymmetric campus workflow layout, and transparent rate table.
- **P1 — Missing typography, tokens & accessibility controls:** Shipped default system fonts, dead `src/App.css` Vite boilerplate, hardcoded `bg-blue-800` classes, double borders+shadows, no Skip-to-Content link, and no user accessibility preferences. Fixed via `PRODUCT.md`, `DESIGN.md`, self-hosted fonts, semantic tokens, and `AccessibilityMenu` (Text Scale, High Contrast, Reduced Motion).
- **P1 — Weak footer & Lovable leftovers:** Replaced 1-line footer with full institutional BCP footer & copyright; deleted unused `public/og-image.png`, `public/placeholder.svg`, and `src/App.css`.

## 4. Security, Concurrency & Operational Trade-Offs

- **Concurrent Gate Check-In Locking:** Added MySQL/MariaDB `SELECT ... FOR UPDATE` inside `sessions.php` Time-In transaction (gracefully compatible with SQLite in local unit/integration tests) to prevent simultaneous bay double-assignment.
- **Offline Password Recovery Without SMTP:** Uses SHA-256 hashed 15-minute single-use tokens (`password_reset_tokens`) with local campus verification code display so XAMPP/Docker users can test and operate recovery offline without external mail servers.
- **Idempotent Offline Queue:** Every offline-queued gate check-in carries a unique `clientRequestId` preventing duplicate sessions on reconnect.
