# ADR-002: Vanilla PHP 8+ PDO & MySQL/MariaDB Architecture (XAMPP & Ubuntu LAMP)

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

Earlier experiments migrating the backend to Supabase proved unreliable and mismatched for a local campus deployment at Bestlink College of the Philippines (BCP) — Millionaire's Village Campus. Furthermore, Rodney B. Bagay's BSIT groupmates are primarily familiar with configuring **XAMPP Control Panel** (Apache + MySQL/MariaDB + phpMyAdmin), while primary development happens on **Ubuntu 24.04 LTS**.

## Decision

1. Keep the backend strictly in **vanilla PHP 8+ with PDO** under `backend/` (separate from React `src/`), requiring zero Composer packages or external cloud services.
2. Use a single idempotent MySQL/MariaDB schema (`database/schema.sql`) targeting database `parkwise_bcp`.
3. Resolve database settings deterministically: `PARKWISE_DB_DSN` (isolated tests) → `DB_*` environment variables → gitignored `backend/config/db.local.php` → XAMPP defaults (`127.0.0.1:3306`, user `root`, empty password).
4. Serve the React/TypeScript/Vite frontend with a clean `/api` proxy in development (`vite.config.ts`) and configurable `VITE_API_BASE_URL` for Apache/XAMPP static deployment.

## Consequences

- Drop-in compatibility with XAMPP Control Panel (`htdocs`) and Ubuntu 24.04 LTS (`php -S` or Apache2).
- Deterministic automated backend integration testing using PHP's built-in server and `pdo_sqlite`/`pdo_mysql`.
