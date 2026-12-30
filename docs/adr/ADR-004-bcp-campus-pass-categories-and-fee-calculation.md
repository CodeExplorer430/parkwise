# ADR-004: BCP Campus Pass Categories, Wheel Classes & Fee Calculation Model

- **Status:** Accepted *(Vehicle taxonomy superseded by ADR-006; VIP penalty/surcharge rule refined in Spec 007)*
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

The original student handover (`legacy/01-handover-html-css`) modeled BCP Millionaire's Village Campus parking around three real-world entry flows (**VIP**, **With BCP Sticker**, **Guest / Without Sticker** with Reference Number tracking) and four vehicle wheel classes (**2 Wheels**, **3 Wheels**, **4 Wheels**, **6+ Wheels**). The later `parkwise-system` prototype replaced these with generic mock Car/Motorcycle/Truck data and lacked Time-In/Time-Out transactions.

## Decision

1. Model four canonical vehicle wheel classes in `vehicle_types`: `2wheels`, `3wheels`, `4wheels`, `6plus_wheels`, each with configurable `base_rate`, `hourly_rate`, `max_daily`, and `sticker_discount_pct` in Philippine Pesos (`₱`).
2. Model three campus pass categories on vehicles and parking sessions:
   - `vip`: Exempt (`₱0.00` due, `payment_status = 'exempt'`).
   - `sticker`: BCP campus vehicle sticker holder; receives `sticker_discount_pct` off the standard computed fee.
   - `guest`: Visitor without sticker; charged `base_rate + max(0, ceil(durationMinutes / 60) - 1) * hourly_rate`, multiplied by `parking_types.multiplier`, capped at `max_daily`.
3. Issue a unique Reference Number (`BCP-YYYYMMDD-XXXX`) on every Time-In and enforce atomic database transactions on Time-In (verify slot available & plate not already parked → insert session → mark slot occupied) and Time-Out (lookup active session → compute duration & ₱ fee → complete session → free slot).

## Consequences

- Preserves 100% of Rodney B. Bagay's campus HCI workflows inside a unified, transactional React + PHP architecture.
- Fee logic lives in a pure PHP helper (`backend/lib/fee_calculator.php`) that is directly unit-tested across all boundary durations.
