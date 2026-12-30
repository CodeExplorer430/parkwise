# ParkWise — Durable Planning & Gate Contract (`PLANS.md`)

## Spec-Driven Lifecycle

All material changes follow the recurring v4.0 lifecycle:

`Discover → Baseline → Specify → Clarify → Plan → Analyze → Authorize → Implement → Verify → Reconcile → Review → Integrate → Release (if authorized)`

## Spec Package Format (`specs/<NNN>-<slug>/`)

Reserve the next numeric ID in `specs/README.md` before writing. Each non-trivial spec package maintains:

1. `context-pack.md` — Exact base SHA, authority, relevant files, non-goals, data classification.
2. `spec.md` — Actors, workflows, state transitions, invariants, functional/non-functional requirements, negative/abuse paths, contracts, acceptance criteria.
3. `plan.md` — Architecture, ADR links, migration/compatibility, risks, rollback, verification strategy.
4. `tasks.md` — Ordered tasks with requirement/control traceability IDs, write paths, and test targets.
5. `handoff.md` — Exact candidate SHA, executed commands, PASS/FAIL/BLOCKED/NOT VERIFIED/N/A/WAIVED evidence table, resource audit, current gate, and next safe action.

## Spec State Transitions

`DRAFT → APPROVED (human owner) → IN_IMPLEMENTATION → IMPLEMENTED → VERIFIED (exact SHA) → ACCEPTED (human owner)`

Separate states: `BLOCKED`, `DEFERRED`, `SUPERSEDED`, `REJECTED`.

## Lifecycle Gates

| Gate | Requirement |
| --- | --- |
| **Gate A** | Approved scope, spec, plan, risks, authority, and acceptance criteria. |
| **Gate B0** | Foundation ready (harness, constitution, ADRs, schema, skeleton, verification script). |
| **Gate B1** | Local candidate verified (`npm run verify` passes with zero project-controlled warnings, positive + negative tests, exact SHA recorded in `handoff.md`, zero resource leaks). |
| **Gate B2** | Remote integration / PR review / merge (human-owned unless explicitly authorized). |
| **Gate C / D** | Production readiness, release authorization, and post-deploy verification (human-owned). |
