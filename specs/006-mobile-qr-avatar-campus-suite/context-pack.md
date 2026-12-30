# Context Pack — Spec 006 (Mobile QR Zoom, Profile Photo Upload & Campus Feature Suite)

- **Spec ID:** `006`
- **Slug:** `006-mobile-qr-avatar-campus-suite`
- **Base Commit:** `065d74f`
- **Target Runtime:** Vercel Hobby + Render Free Docker (ephemeral FS) + TiDB Cloud Serverless Singapore (`$0` cap) + Docker MariaDB 11.4 + XAMPP/LAMP/WAMP.
- **Hard Constraints:** Zero paid services (`$0/month`), strict TypeScript, ESLint `--max-warnings=0`, every source file `<= 400` physical lines, zero webroot file uploads (DB-backed validated `256x256` WebP/JPEG data URI `<= 150 KB`), additive zero-downtime DB migration on live TiDB Cloud.
