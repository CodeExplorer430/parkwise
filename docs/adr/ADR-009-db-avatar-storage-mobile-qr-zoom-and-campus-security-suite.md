# ADR-009: DB-Persisted Avatars, Full-Screen Mobile QR Zoom & Campus Security Suite

- **Status:** Accepted
- **Date:** 2026-12-30
- **Spec:** `006-mobile-qr-avatar-campus-suite`

## Context

Render Free Tier uses an ephemeral container filesystem where files written under `/var/www/html/uploads/` are wiped on container sleep, restarts, or redeploys. Meanwhile, BCP drivers scanning QR passes outdoors at the main gate need a bright, full-screen, wake-locked QR code, and campus security needs plate watchlist enforcement, an immutable audit trail, and a zero-login guardhouse occupancy display at `$0/month`.

## Decision

1. **Database-Persisted Cropped Avatars (`users.avatar_url MEDIUMTEXT NULL`):** Client-side Canvas center-crops and compresses avatars to `256×256` WebP/JPEG (~25 KB); PHP strictly validates the base64 image via `getimagesizefromstring()` (`<= 150 KB`, JPEG/PNG/WebP only) without writing files to webroot. Works identically on Render, TiDB Cloud, Docker, and XAMPP.
2. **Full-Screen High-Contrast Mobile QR Lightbox:** Integrated directly into `QrCodeGraphic` so Entry Stubs, Digital Passes, and Receipts all get tap-to-zoom, Screen Wake Lock, and Save PNG automatically.
3. **Zero-Cost Campus Operations Suite:** Add `change_password.php`, `plate_watchlist` + `watchlist.php`, `audit_logs` + `audit_logs.php`, public non-PII `public_occupancy.php` (`/kiosk`), A4 Gate Rate Signage, and a dismissible PWA install banner.

## Consequences

- Zero paid object storage (S3/R2) required; zero webroot upload RCE surface.
- Existing MySQL/TiDB databases upgrade cleanly via idempotent `INFORMATION_SCHEMA.COLUMNS` check in `scripts/seed-remote-db.php`.
