# Context Pack — Spec 001: ParkWise BCP Consolidation & Rebuild

- **Spec ID:** `001-parkwise-bcp-consolidation`
- **Status:** `IN_IMPLEMENTATION` (approved by human owner on 2026-12-30)
- **Operating Mode:** Spec-driven agentic delivery (`R` + `W` + post-Gate-B1 local cleanup of 3 source dirs; `P`/`I` denied)
- **Base Commit (`main`):** `daf3be4e922c1f6e0e8cd98428f9d5d90cee154b` (`parkwise-system`)
- **Preserved Legacy Commit (`legacy/rodney-v1`):** `5ff310b` (`parking-system-ni-rodney/parking-system`, 8 commits)

## Controlling Authorities

1. `/home/apollo/Projects/Resources/AI-Driven-Software-Engineering-Instructions/v4/AI_DRIVEN_SOFTWARE_ENGINEERING_INSTRUCTIONS_v4.0.md`
2. `.specify/memory/constitution.md`
3. `specs/001-parkwise-bcp-consolidation/spec.md`
4. `AGENTS.md`

## Source Inventory

- `legacy/01-handover-html-css/` — Original student HTML5/CSS3 handover (Rodney B. Bagay & BSIT groupmates, CCS1201/ADV02, Nov 2024).
- `legacy/02-bcp-php-v1/` — Consolidated PHP/HTML v1 (`bcp-parking-system`, DB password sanitized).
- `legacy/03-hybrid-php-v2/` — Hybrid PHP/SQL v2 (`parking-system-ni-rodney/parking-system`).
- `src/` — Existing React 18 + TS + Vite + Tailwind + shadcn/ui base from `parkwise-system`.

## Non-Goals & Constraints

- Do **not** touch `/home/apollo/Projects/Freelance/Rodney_SPMS`.
- Do **not** introduce Supabase, Composer/Laravel, or unapproved external npm dependencies.
- Do **not** push to GitHub or modify remote repo settings automatically.
- **Data Classification:** Synthetic academic demo fixtures only; no real student PII or real credentials (RA 10173 minimization).
