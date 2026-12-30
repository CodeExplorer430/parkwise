# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Campus Gate Attendants (Primary Operational Users):** Bestlink College of the Philippines (BCP) — Millionaire's Village Campus gate security personnel working morning and afternoon shifts in bright outdoor/gatehouse conditions on laptops or tablets. Their job is to check vehicles in and out in under 20 seconds, issue Guest Reference Numbers, verify BCP Stickers and VIP passes, collect ₱ parking fees accurately, print/show receipts, and watch for overstaying vehicles.
2. **Campus Parking Administrators (Facilities & Security Office):** Manage campus bay inventory, allowed vehicle classifications, grace periods, hourly/daily ₱ fee rates, sticker discounts, manual fee adjustments/waivers with audit reasons, user/driver accounts, and daily/weekly/monthly occupancy and revenue reports.
3. **Students, Faculty, Staff & Campus Visitors (Self-Service Drivers):** BCP BSIT/BSCpE/BSBA/BSCrim/BSHM/SHS commuters and parents/visitors who register their vehicles (bicycle/e-bike, motorcycle, tricycle/e-trike, car/SUV, school service van), inspect live campus bay availability and rates before arrival, and track their parking history and receipts.

## Product Purpose

ParkWise digitizes campus gate entry/exit tracking, bay allocation, duration-based Philippine Peso (₱) billing, and occupancy analytics specifically for **Bestlink College of the Philippines (BCP) — Millionaire's Village Campus** (Lot 762, cor. Topaz St. & Sapphire St., Millionaire's Village, Barangay San Agustin, Novaliches, Quezon City). Originated Sept–Dec 2024 as a BSIT CCS1201/ADV02 Human-Computer Interaction project for Rodney B. Bagay and groupmates, engineered to run reliably offline/on-premises via XAMPP, LAMP, WAMP, Laragon, Herd, Sail, DDEV, or Docker Compose.

## Positioning

Unlike generic SaaS mall-parking templates or cloud-dependent prototypes, ParkWise mirrors real Philippine college campus parking workflows inside a residential subdivision: BCP Sticker vs. VIP vs. Guest Reference Number passes, realistic campus-allowed vehicle classes (bicycle/e-bike through school service vans — excluding highway cargo trucks), configurable drop-off grace periods, offline-tolerant gate queuing, and zero-dependency vanilla PHP + MariaDB/MySQL portability.

## Operating Context

- **Hardware & Lighting:** Gatehouse desktop/laptop displays and mobile phones in daylight; must stay high-contrast, crisp, and scannable at a glance.
- **Network Reality:** Campus Wi-Fi/LAN may dip intermittently; PWA Service Worker caching and offline gate queueing prevent gatehouse stalls.
- **Local Stacks:** Docker Compose (`mariadb:11.4` + `php:8.3-apache` + `caddy`), XAMPP Control Panel, WAMP, LAMP, Laragon, Laravel Herd, Laravel Sail, and DDEV.

## Capabilities and Constraints

- All 11 modules from `docs/Core-Features-and-Requirements-of-Parking-System.docx`: Authentication/RBAC/Password Recovery, Customer CRUD & History, Vehicle & Parking Types CRUD, Duration & Grace-Period Tracking, Automated & Manually Adjusted ₱ Fee Management with Official Receipts, Vehicle Registration & Per-Vehicle History, Auto/Manual Slot Assignment & Bay Management, Offline PWA & Sync Queue, Daily/Weekly/Monthly Reports & CSV Export, Live Overstay & Capacity Notifications, and Admin Command Console.
- Zero Composer dependencies; zero cloud/Supabase lock-in; RA 10173 data minimization (synthetic demo fixtures only in seed data).

## Brand Commitments

- **Name:** ParkWise (BCP — Millionaire's Village Campus).
- **Official Assets:** Official Bestlink College of the Philippines seal (`public/bcp-logo.png`) and official Millionaire's Village Campus building photograph (`public/images/bcp-mv-campus-hero.jpg`, sourced from `https://bcp.edu.ph/campuses/millionaires-village.jpg`).
- **Tone:** Grounded Philippine institutional clarity — direct action verbs, Philippine Peso (`₱`) formatting, zero hype or AI-SaaS clichés.

## Evidence on Hand

- `docs/Core-Features-and-Requirements-of-Parking-System.docx` (11 core + optional requirements)
- `public/bcp-logo.png` (official BCP seal)
- `public/images/bcp-mv-campus-hero.jpg` (official BCP MV campus photo from `bcp.edu.ph`)
- `legacy/` (Sept–Dec 2024 student handover & historical iterations)

## Product Principles

1. **Speed at the Gate:** Time-In and Time-Out require minimal keystrokes, smart auto-bay assignment, and unmistakable reference/receipt confirmation.
2. **Campus Realism Over Generic Templates:** Vehicle classes, bay zones, LTO plates, courses, and fee rules reflect real BCP Millionaire's Village operations.
3. **Server-Side Truth & Auditability:** Every fee, role check, manual discount reason, and bay lock is enforced atomically in PHP + SQL.
4. **Universal Accessibility & Daylight Legibility:** WCAG 2.2 Level AA baseline plus explicit user controls for text scale, high contrast, and reduced motion.

## Accessibility & Inclusion

- Target: **WCAG 2.2 Level AA** across desktop (`1440px`) and mobile (`390px`).
- Non-color-only bay and alert statuses (icon + text + shape), keyboard-first navigation, skip-to-content link, `aria-live="polite"` feedback, accessible confirmation dialogs, and user-adjustable text size / high-contrast / reduced-motion preferences.
