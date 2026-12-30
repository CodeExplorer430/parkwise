# ADR-001: Repository Consolidation & Legacy Preservation

- **Status:** Accepted
- **Date:** 2026-12-30
- **Owner:** Project Author / Maintainer

## Context

The BCP Millionaire's Village Campus parking system evolved across three separate directories in `/home/apollo/Projects/Freelance/`:
1. `parking-system-ni-rodney/Parking Sytem-20241128T174312Z-001/` — Original Sept–Dec 2024 HTML5/CSS3 student handover.
2. `bcp-parking-system/` — First PHP/HTML consolidation refactor.
3. `parking-system-ni-rodney/parking-system/` — Second hybrid React/PHP prototype (`5ff310b`, 8 commits).
4. `parkwise-system/` — Latest React/TS/Vite/Tailwind/shadcn redesign (`daf3be4`, 13 commits) with uncommitted local PHP API work.

Maintaining scattered copies created broken relative include paths, duplicate assets, conflicting schemas, and leaked local credentials.

## Decision

1. Consolidate all iterations into `/home/apollo/Projects/Freelance/parkwise` using `parkwise-system` as the `main` branch base.
2. Preserve the 8-commit Git history of `parking-system-ni-rodney/parking-system` intact on a dedicated branch `legacy/rodney-v1`.
3. Preserve the three historical working snapshots read-only under `legacy/` (`01-handover-html-css/`, `02-bcp-php-v1/`, `03-hybrid-php-v2/`), sanitizing hardcoded local DB passwords before committing.
4. Promote official BCP branding and vehicle category imagery to `public/` and remove the three redundant directories after Gate B1 passes. Leave unrelated sibling project `Rodney_SPMS` untouched.

## Consequences

- Single source of truth for GitHub (`parkwise`) and portfolio presentation.
- Full academic and commit lineage preserved without polluting the active codebase or leaking credentials.
