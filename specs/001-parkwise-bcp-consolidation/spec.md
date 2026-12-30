# Specification — 001: ParkWise (BCP — Millionaire's Village Campus)

- **Spec ID:** `001-parkwise-bcp-consolidation`
- **State:** `IN_IMPLEMENTATION`
- **Domain:** Campus Parking Management System — Bestlink College of the Philippines (BCP), Millionaire's Village Campus

## 1. Actors & Roles

| Role | Capabilities | Restrictions |
| --- | --- | --- |
| `admin` | Full campus oversight: Gate Time-In/Out, slot status management, fee & sticker-discount configuration, vehicle/parking type CRUD, analytics, all vehicles & sessions. | Cannot bypass server-side validation or transactional slot locks. |
| `attendant` | Campus gate operations: Gate Time-In (Guest/Sticker/VIP), Gate Time-Out lookup & receipt, live slot grid management, vehicle registration, operational metrics. | Cannot edit fee structures or vehicle/parking type definitions (`403 Forbidden`). |
| `customer` | Self-service campus driver portal: register/remove own vehicles, view live campus slot availability & rates, view own parking session history, edit own profile. | Cannot access `/admin`, cannot perform Gate Time-In/Out or edit fees/types/other users' vehicles (`403 Forbidden`). |

## 2. Domain Entities, States & Invariants

### Vehicle Wheel Classes (`vehicle_types`)
- `2wheels` (Motorcycle / Scooter), `3wheels` (Tricycle / E-Trike), `4wheels` (Car / SUV / Van), `6plus_wheels` (Truck / Bus / Delivery).

### Pass Categories
- `guest`: Visitor without campus sticker. Auto-assigned unique Reference Number `BCP-YYYYMMDD-XXXX`. Charged standard fee.
- `sticker`: BCP campus vehicle sticker holder (`sticker_number` required). Discounted by `vehicle_types.sticker_discount_pct`.
- `vip`: Authorized VIP guest/official (`vip_name` required). Fee exempt (`₱0.00`, `payment_status = 'exempt'`).

### State Transitions & Server-Side Invariants
- **Slot states:** `available` → `occupied` (on Time-In) → `available` (on Time-Out); admin/attendant may toggle `available ↔ reserved | maintenance` only when not `occupied`.
- **Session states:** `parked` → `completed` (monotonic; completed sessions cannot be timed out twice).
- **Invariants (enforced in PHP transactions + SQL constraints):**
  - `INV-01`: An already `occupied`, `reserved`, or `maintenance` slot cannot accept a new Time-In (`409 Conflict`).
  - `INV-02`: A plate number with an active `parked` session cannot be timed in again until timed out (`409 Conflict`).
  - `INV-03`: Time-In atomically inserts `parking_sessions` and updates `parking_slots.status = 'occupied'`.
  - `INV-04`: Time-Out atomically calculates elapsed minutes & `amount_due` (₱), sets `exit_time` & `status = 'completed'`, and resets `parking_slots.status = 'available'`.

## 3. Functional Requirements

- **REQ-01 (Consolidation & Lineage):** Single `/home/apollo/Projects/Freelance/parkwise` repo preserving `main` (`parkwise-system`), `legacy/rodney-v1` (`5ff310b`), and read-only `legacy/` archive with zero leaked passwords.
- **REQ-02 (Authentication & Profile):** Session-based `login`, `signup`, `logout`, `me` (GET/PUT) with bcrypt hashing and `session_regenerate_id(true)`.
- **REQ-03 (Gate Operations):** Time-In (Guest/Sticker/VIP + wheel class + compatible slot + generated Reference Number) and Time-Out (lookup by Reference Number, Sticker Number, VIP Name, or Plate Number + live ₱ calculation + receipt).
- **REQ-04 (Live Parking Slots):** Real-time slot grid filtered by zone (`2wheels`, `3_4wheels`, `6plus_wheels`, `vip`, `pwd`) with modal Time-In/Time-Out and admin status control.
- **REQ-05 (Vehicle Registry):** Role-scoped CRUD for vehicles with duplicate plate conflict handling (`409`).
- **REQ-06 (Fee & Type Administration):** Admin-only fee updates (`baseRate`, `hourlyRate`, `maxDaily`, `stickerDiscountPct`) and vehicle/parking type CRUD.
- **REQ-07 (Campus Analytics & History):** Live KPIs, 7-day revenue chart, hourly check-in usage chart, pass-category distribution, and searchable session history.
- **REQ-08 (BCP Branding & Accessibility):** Official BCP logo (`/bcp-logo.png`), Millionaire's Village Campus copy, PHP Peso (`₱`) formatting, WCAG 2.2 AA baseline (semantic landmarks, labels, non-color-only badges, loading/empty/error/unauthorized states, confirmation dialogs).

## 4. Negative / Abuse Paths (Must Be Verified)

- Unauthenticated calls to protected endpoints → `401 Unauthorized`.
- `customer` attempting `PUT /api/fees.php`, `POST /api/types.php`, `POST /api/sessions.php`, or deleting another user's vehicle → `403 Forbidden`.
- Malformed JSON or missing required fields → `400 Bad Request` with structured `{ error, code }`.
- Duplicate signup email, duplicate vehicle plate, double-booked slot, or duplicate active plate Time-In → `409 Conflict`.
- Nonexistent session/slot/vehicle IDs or repeat Time-Out → `404 Not Found` / `409 Conflict`.

## 5. Non-Functional & Compliance Requirements

- **XAMPP & Ubuntu Parity:** Runs on PHP 8+ PDO with MySQL 8+ / MariaDB 10.4+ (no Composer required).
- **Code Quality:** All handwritten first-party source files `<= 500` physical lines; zero compiler/lint/PHP errors and warnings.
- **Privacy (RA 10173):** Synthetic demo data only; minimal personal fields (`full_name`, `email`, optional `phone`/`department_or_course`); no secret leakage in logs or errors.
