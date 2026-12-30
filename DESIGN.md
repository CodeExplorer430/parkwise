# ParkWise Design System (`DESIGN.md`)

> Grounded institutional design language for **ParkWise — Bestlink College of the Philippines (BCP) — Millionaire's Village Campus**.

## Modes

- **Persuade (`/` Landing Page):** Architectural institutional authority. Leads with real BCP Millionaire's Village Campus photography (`public/images/bcp-mv-campus-hero.jpg`), clear typographic hierarchy, transparent campus vehicle rate matrix, and direct entry into the portal.
- **Operate (`/dashboard`, `/admin`, Auth):** Viewport-locked (`h-dvh overflow-hidden`) **Light Cool-Slate Sidebar (`#F1F4F8`)** App Shell with BCP Royal Navy (`#0B2A5B`) active states, automatic tablet icon-rail collapse (`768px–1180px`), mobile drawer (`< 768px`), compact `52px` utility topbar with `Ctrl+K` command search, split-pane Gate Desk (`>= 1024px`), scannable Code 128B barcodes & ISO 18004 QR codes, tabular numerals, and zero marketing chrome inside authenticated workspaces.

## Color Tokens (`src/index.css`)

| Token | Value (Light) | High-Contrast Mode | Role |
| --- | --- | --- | --- |
| `--background` | `#F8F7F4` (Warm Paper) | `#FFFFFF` | Primary page canvas (eliminates harsh sterile white glare) |
| `--card` | `#FFFFFF` | `#FFFFFF` | Elevated content & operational panels |
| `--foreground` | `#0F172A` (Deep Ink) | `#000000` | Primary body & heading text (`>= 12:1` contrast) |
| `--muted-foreground` | `#475569` (Slate 600) | `#1E293B` | Secondary captions & labels (`>= 6.5:1` contrast) |
| `--primary` | `#0B2A5B` (BCP Royal Navy) | `#061B3D` | Primary CTAs, active nav, institutional headers |
| `--accent-gold` | `#C88A1E` (BCP Campus Gold) | `#9A6700` | Institutional seal accent, VIP badges, subtle markers |
| `--status-available` | `#15803D` / `#ECFDF5` | `#14532D` / `#FFFFFF` | Open bays (always paired with checkmark + text) |
| `--status-occupied` | `#B91C1C` / `#FEF2F2` | `#7F1D1D` / `#FFFFFF` | Occupied bays (always paired with clock icon + plate) |
| `--status-reserved` | `#A16207` / `#FEFCE8` | `#713F12` / `#FFFFFF` | Reserved bays (always paired with lock icon + text) |
| `--status-overstay` | `#9A3412` / `#FFF7ED` | `#7C2D12` / `#FFFFFF` | Overstay alert state (alert triangle + duration) |

## Typography (Self-Hosted in `public/fonts/`)

- **Display & Headings:** `Red Hat Display` (weights 600, 700, 800; tight tracking `-0.02em`, never below `-0.04em`).
- **UI & Body:** `IBM Plex Sans` (weights 400, 500, 600; body measure `65–75ch`, line-height `1.6`).
- **Data / Plates / Reference # / Currency:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` strictly for LTO plate numbers (`NGA-4821`), ticket references (`BCP-20261230-A1F2`), official receipts (`OR-...`), timestamps, and `₱` currency columns.

## Layout, Elevation & Motion Discipline

- **Single-Declared Elevation:** Operational cards use a crisp `1px solid var(--border)` border without muddy drop shadows. Only floating overlays (dialogs, dropdowns, sticky bars, hero frame) carry soft offset elevation.
- **Radius Scale:** `12px` (`0.75rem`) for primary cards/panels, `8px` (`0.5rem`) for inputs/buttons, full pill strictly for compact status badges.
- **Explicit Craft Bans (Zero AI-Slop):**
  - Never place a kicker/eyebrow pill above an `<h1>` or section `<h2>`.
  - Never use generic 3-equal-box icon+heading+text SaaS grids as landing structure.
  - Never use gradient-clipped text, decorative blur blobs, one-sided colored card bars, or emoji standing in for Lucide icons.
  - Never rely on color alone for bay or alert status.
- **Motion:** Subtle `180ms` ease-out transitions on interactive state changes; `prefers-reduced-motion` and user Reduced Motion toggle preserve clear focus/state swaps without jarring animation.

## Accessibility Controls (User-Configurable)

- Persistent `localStorage` preferences via `AccessibilityMenu`:
  - **Text Scale:** Standard (`100%`), Comfortable (`112%`), Large (`125%`).
  - **Contrast:** Standard vs. High Contrast (`[data-contrast="high"]`).
  - **Motion:** Standard vs. Reduced (`[data-reduced-motion="true"]`).
- Keyboard-first bay cards (`<button>`), Skip-to-Main-Content link, `AlertDialog` confirmations for all destructive operations, and polite `aria-live` status updates.
