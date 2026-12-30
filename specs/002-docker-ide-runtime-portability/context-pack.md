# Context Pack — Spec 002: Dockerized Testing, Cross-IDE & Multi-Runtime Portability

- **Spec ID:** `002-docker-ide-runtime-portability`
- **Status:** `IN_IMPLEMENTATION` (approved by human owner on 2026-12-30)
- **Base SHA (`main`):** `782d301` (reconciled with `origin/main` `69d52af`)
- **Preserved Remote Lineage:**
  - `legacy/rodney-v1` → `5ff310b` (matches `CodeExplorer430/parking-system` HEAD)
  - `legacy/supabase-experiment` → `69d52af` (Dec 6–9 Supabase experiment on `CodeExplorer430/parkwise`)
- **Host Verification Environment:** Docker `29.10.2`, Docker Compose `v2.40.3`, Ubuntu 24.04.5 LTS, 61 GiB free disk on `/`.
- **Action Profile:** `R` + `W` (local repo files, Docker build/test with guaranteed `down -v` teardown, local Git commits). `P` (remote push) and `D` (deleting GitHub repos) remain human-only.
