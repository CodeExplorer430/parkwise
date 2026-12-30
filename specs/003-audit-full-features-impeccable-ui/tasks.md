# Technical Plan & Tasks — Spec 003

- **Linked ADR:** `ADR-006`
- **Modularity Guardrail:** Every handwritten source file `<= 500` physical lines (`<= 400` target).
- **Verification Gates:** `npm run verify` + `npm run test:docker` (MariaDB 11.4) + live 3-container rebuild + `impeccable detect` / `measure align` on live `1440x900` & `390x844` + visual screenshot review + authorized `gh repo edit` & `git push origin main`.

| Task ID | Scope | Status |
| --- | --- | --- |
| `T-301` | Official BCP hero photo, self-hosted fonts (`Red Hat Display`, `IBM Plex Sans`, `JetBrains Mono`), `PRODUCT.md`, `DESIGN.md`, audit doc, ADR-006, Spec 003 | `DONE` |
| `T-302` | Upgrade `database/schema.sql` & `test_schema_sqlite.sql` with realistic 5 BCP vehicle types & 30-day PH campus seed data | `DONE` |
| `T-303` | Implement all new/updated PHP APIs (`forgot_password`, `reset_password`, `customers`, `notifications`, `sessions`, `slots`, `vehicles`, `fees`, `analytics`) + unit (25) & HTTP/RBAC tests (37) | `DONE` |
| `T-304` | Implement Impeccable design system (`index.css`, tokens, AccessibilityMenu, Footer, Header, Navbar) & redesigned Landing + Auth + ForgotPassword | `DONE` |
| `T-305` | Implement full 11-feature workspace components (Auto-Assign Gate, ReceiptModal, Types CRUD, CustomerManagement, NotificationBell, ReportsExport, Offline PWA/Sync) | `DONE` |
| `T-306` | Run Gate B1 local + containerized MariaDB 11.4 + Impeccable live audit (`1440x900` & `390x844`), fix all findings to 0 | `DONE` |
| `T-307` | Capture Chrome screenshots & demo GIF/MP4, polish `README.md`, commit, update GitHub About/topics & push | `DONE` |
