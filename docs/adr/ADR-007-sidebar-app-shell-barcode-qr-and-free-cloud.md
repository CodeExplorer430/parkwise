# ADR-007: Sidebar App Shell, Barcode/QR Gate Ticketing & $0 Free-Tier Cloud Architecture

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

Spec 003 delivered all 11 campus modules and Impeccable public/dashboard styling, but authenticated workspaces still used a scrolling website chrome (top navbar + horizontal tabs + marketing footer) without dedicated tablet icon-rail responsiveness or scannable gate tickets/passes. Additionally, live internet hosting is desired at **$0/month** with zero paid subscriptions using locally authenticated free-tier platforms (TiDB Cloud Serverless, Render Free Docker Web Service, Vercel Hobby / Netlify).

## Decision

1. **Operate-Mode Sidebar App Shell:** Adopt a viewport-locked (`h-dvh overflow-hidden`) Light Cool-Slate collapsible sidebar (`#F1F4F8`, BCP Royal Navy `#0B2A5B` active states) with automatic tablet icon-rail collapse (`768px–1180px`), mobile drawer (`< 768px`), compact `52px` utility topbar, URL-synced `?view=` state, `Ctrl+K` Command Palette (`cmdk`), and Split-Pane Gate Desk.
2. **Code 128B + ISO 18004 QR Codes:** Combine zero-dependency pure TypeScript Code 128B SVG barcodes with MIT `qrcode` SVG rendering and dual-mode scanning (USB/Bluetooth keyboard wedge + `BarcodeDetector`/`jsqr` camera fallback) across Entry Tickets, Official Receipts (with A4/80mm thermal toggle), and Driver Digital Campus Passes.
3. **Zero-Cost Cloud Stack with First-Party Session Cookies:**
   - **Database:** TiDB Cloud Serverless (Singapore, `--spending-limit-monthly 0`), accessed over mandatory TLS (`DB_SSL=true`, `/etc/ssl/certs/ca-certificates.crt`) while remaining 100% compatible with local XAMPP/LAMP/Docker without TLS.
   - **Backend:** Render Free Docker Web Service using `docker/entrypoint.sh` to bind `${PORT:-80}` dynamically (`PORT=10000` on Render, `80` locally).
   - **Frontend Proxy:** `vercel.json` and `netlify.toml` reverse-proxy `/api/*` same-origin to the Render API so `PARKWISE_SESSID` stays first-party across iPad Safari, Chrome, and Firefox.
   - **Keepalive:** Provide `scripts/render-keepalive.sh` and manual-only `.github/workflows/render-keepalive.yml` (cron commented out by default to preserve Render's 750h/month free workspace pool).

## Consequences

- True tablet/desktop POS ergonomics at the BCP campus gate with sub-second scan workflows.
- Zero cloud subscription cost (`$0/mo` hard-capped TiDB + Free Render + Free Vercel Hobby) with zero loss of local XAMPP/Docker portability.
