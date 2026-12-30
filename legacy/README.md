# Legacy Archive — ParkWise (BCP Millionaire's Village Campus)

This directory preserves the three historical iterations of the Bestlink College of the Philippines (BCP) — Millionaire's Village Campus parking system created between **September and December 2024** as part of *CCS1201/ADV02: Introduction to Human Computer Interaction* (BSIT sophomore final term project for client **Rodney B. Bagay** and his groupmates).

These files are kept **read-only** for academic provenance, portfolio reference, and architectural traceability. Do not deploy or modify files inside `legacy/`.

## Snapshot Lineage

| Folder | Original Source Directory | Timeframe | Summary |
| --- | --- | --- | --- |
| `01-handover-html-css/` | `parking-system-ni-rodney/Parking Sytem-20241128T174312Z-001/Parking Sytem/` | Nov 2024 | Original client handover organized into 6 standalone folders (`Duration Management`, `Parking Fee Management`, `Parking Slot Management`, `Type Management`, `User Management`, `Vehicle Management`) built with static HTML5/CSS3 and partial PHP stubs. |
| `02-bcp-php-v1/` | `bcp-parking-system/` | Nov–Dec 2024 | First consolidation refactor unifying static assets, HTML pages, and vanilla PHP/PDO backend scripts. **Security note:** Hardcoded local MySQL password in `config/config.php` and `includes/db.php` was sanitized (`getenv('DB_PASS') ?: ''`) during archival. |
| `03-hybrid-php-v2/` | `parking-system-ni-rodney/parking-system/` | Nov 2024 | Second iteration pairing a Tailwind-styled vanilla PHP/MySQL app (`database.sql` with Sticker/VIP/Reference Number flows) with an early React prototype. The complete 8-commit Git history of that repository is preserved intact on branch `legacy/rodney-v1` (commit `5ff310b`). |

## Promotion into Current `parkwise`

- Official BCP logo (`bestlink_college_of_the_philippines_logo.png`) → `public/bcp-logo.png`
- Vehicle category images (`2wheel.jpg`, `3wheel.jpg`, `4wheel.jpg`, `8wheel.jpg`) → `public/images/`
- Campus domain workflows (`With Sticker`, `VIP`, `Guest / Reference Number`, `2/3/4/6+ Wheels`, `Time-In / Time-Out`, `Fee Management`) → rebuilt cleanly in `src/`, `backend/`, and `database/schema.sql`.
