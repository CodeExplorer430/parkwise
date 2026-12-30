# ADR-008: Isolated Thermal POS Print Engine, Asia/Manila Timezone & Production Security Hardening

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

Live cloud testing and a comprehensive post-Spec-004 audit exposed four P0 defects:
1. Calling `window.print()` inside Radix modals printed the full dimmed dashboard and dark backdrop onto A4 paper, breaking 58mm/80mm POS thermal printers.
2. Backend PHP and remote TiDB/Render containers defaulted to UTC, shifting all Philippine campus timestamps and daily revenue boundaries by 8 hours.
3. `forgot_password.php` exposed `localResetCode` on public cloud deployments when `PARKWISE_HIDE_LOCAL_RESET_CODE` was omitted.
4. `public/sw.js` cached authenticated `/api/*` JSON responses without clearing on logout.

Additionally, free-tier Render ephemeral `/tmp` sessions reset on container sleep, `tsconfig` had strict null checks disabled, and guards needed hardware testing tools (thermal simulator, camera switcher, image QR decoder, sound cues, lost-ticket workflow, 80mm Z-Reading, and 30-min bay pre-reservations).

## Decision

1. **Isolated Hidden-Iframe Print Engine + ESC/POS Simulator:** Render printable slips (58mm, 80mm, A4) inside a standalone hidden `<iframe>` document with exact `@page` sizing and high-contrast monochrome styling, paired with a pure-TypeScript ESC/POS command generator (`src/lib/escpos.ts`) and interactive Virtual Thermal Printer Simulator.
2. **Manila Timezone & Production-Safe Auth Defaults:** Enforce `Asia/Manila` (`+08:00`) in both PHP and MySQL/MariaDB/TiDB; automatically hide `localResetCode` in HTTPS/production environments; add DB-backed auth rate limiting (`auth_rate_limits`), optional DB-backed persistent PHP sessions (`php_sessions`), duplicate-park `409` + Time-Out `FOR UPDATE` locking, and non-PII-only Service Worker caching (`parkwise-bcp-v4`).
3. **Complete Campus Gate Ergonomics:** Add 80mm Shift Closing Z-Reading, attendant-safe Lost Ticket (`+₱50`) settlement, 30-minute auto-expiring Bay Pre-Reservations (`bay_reservations`), Web Audio POS chimes, and strict TypeScript checking.

## Consequences

- Clean zero-bleed 58mm/80mm/A4 prints verified via headless Chrome PDF rendering.
- Hardened production auth, persistent logins across Render sleep cycles, accurate PHT billing/reporting, and zero unused template bloat.
