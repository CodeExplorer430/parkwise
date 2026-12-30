# ADR-006: Full 11-Module Campus Feature Set, Realistic Vehicle Taxonomy & Impeccable Design System

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

Auditing `parkwise` (`1d28391`) against `docs/Core-Features-and-Requirements-of-Parking-System.docx` and Impeccable's design rubric revealed missing core and optional modules (Password Recovery, Customer CRUD, Types CRUD UI, Grace-Period billing, Manual Fee Adjustments & Official Receipts, Auto-Assign Bays, Offline PWA/Sync, Daily/Monthly Reports & CSV Export, Overstay Notifications), unrealistic highway-truck (`6plus_wheels`) vehicle categorization for a residential-subdivision campus (Millionaire's Village, Novaliches), generic seed data, and AI-slop landing/dashboard patterns.

## Decision

1. Align allowed vehicle types to real BCP Millionaire's Village Campus premises: `bicycle_ebike`, `motorcycle`, `tricycle_etrike`, `car_suv`, and `van_service` with realistic Philippine Peso (`₱`) rates and configurable drop-off grace periods.
2. Implement all 11 modules from `Core-Features-and-Requirements-of-Parking-System.docx` while preserving zero Composer dependencies, XAMPP/Docker parity, `<= 500` LOC handwritten files, and server-side RBAC/transactional integrity (`FOR UPDATE` on MySQL/MariaDB, idempotent `clientRequestId` for offline sync).
3. Establish `PRODUCT.md` and `DESIGN.md` under Impeccable's craft standards: self-hosted typography (`Red Hat Display`, `IBM Plex Sans`, `JetBrains Mono`), BCP Royal Navy & Gold semantic tokens, official BCP Millionaire's Village Campus hero photograph (`bcp.edu.ph`), WCAG 2.2 Level AA baseline + persistent Accessibility Preferences, and an institutional footer & copyright.

## Consequences

- 100% requirements traceability against the original client specification `.docx`.
- Zero AI-slop defects, authentic BCP campus identity, and realistic 30-day operational data for demos and defense walkthroughs.
