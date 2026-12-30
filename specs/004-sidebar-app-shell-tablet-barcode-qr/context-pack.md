# Context Pack — Spec 004: Sidebar App Shell, Tablet Support, Barcode/QR & Free Cloud

- **Base Verified SHA:** `8c8b9d9` (`main`)
- **Authoritative Docs:** `AGENTS.md`, `.specify/memory/constitution.md`, `PRODUCT.md`, `DESIGN.md`, `docs/adr/ADR-006`, `docs/adr/ADR-007`
- **Target Scope:**
  1. Authenticated Light Cool-Slate Sidebar App Shell (`h-dvh overflow-hidden`, Desktop `240px`, Tablet `768px–1180px` icon-rail `60px`, Mobile `< 768px` drawer, compact `52px` topbar, URL-synced `?view=...`, zero marketing footer inside authenticated routes).
  2. Split-Pane Gate Desk, `Ctrl+K` Command Palette (`cmdk`), Registered Plate Auto-Complete, Shift Cash Reconciliation (`paymentBreakdown`), Skeleton Loaders.
  3. Zero-dep Code 128B SVG barcodes + ISO 18004 QR Codes (`qrcode`) + USB/Camera Gate Scanner (`BarcodeDetector` + `jsqr`), Entry Claim Stub (`TicketModal`), Official Exit Receipt QR/Barcode + A4/80mm thermal toggle (`ReceiptModal`), Driver Digital Campus Pass (`DigitalPassModal`).
  4. $0/month free-tier cloud deployment stack: TiDB Cloud Serverless TLS (`DB_SSL=true`), Render dynamic `${PORT:-80}` Docker entrypoint + `render.yaml`, Vercel/Netlify same-origin `/api/*` proxy (`vercel.json`, `netlify.toml`), disabled-by-default keepalive (`scripts/render-keepalive.sh`, `.github/workflows/render-keepalive.yml`), and pure-PHP remote DB seeder (`scripts/seed-remote-db.php`).
