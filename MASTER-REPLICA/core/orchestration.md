# Core: Orchestration

How MASTER REPLICA coordinates engines, tracks state, and hands outputs
forward. The orchestrator (`SKILL.md`) owns the pipeline; this file defines
the contracts and bookkeeping rules engines must respect.

## State model

The pipeline has one authoritative state, kept in `.replica/`:

- `plan/screen-inventory.md` — the master list of screens (S01…) and their
  reconstruction status. Every other artifact references screens by these IDs.
- `plan/component-inventory.md` — the master component list (C01…).
- `plan/asset-inventory.md` — the master asset list (A01…) with preservation
  status. **Nothing ships unless every row is `preserved` or `approved`.**
- `plan/design-tokens.json` — the single source of truth for style values.
  Components never hard-code hex/px; missing values get added here.
- `reports/` — per-stage reports with dates. Append-only per stage.
- `lessons.md` — per-target failure patterns. Read at kickoff, append at
  delivery.

## Inter-engine contracts

| Producer → Consumer | Handoff artifact | Consumer's obligation |
|---|---|---|
| recon → design | screen + component inventories | design fills tokens for every component state listed |
| recon → architect | flows + inferred data model (confidence-labeled) | architect converts only `high` confidence into schema; rest flagged |
| design → build | tokens.json + component specs | build uses tokens only; never raw values |
| architect → build | architecture + build order | build follows order; deviations logged |
| build → diff | clone captures at reference viewports | diff compares only same-viewport, same-state pairs |
| diff → build | drift report with evidence | build fixes drifts only; no drive-by refactors |
| test → build | bugs.md | build fixes S1/S2 first, test-first |
| functional-audit → build | functional-audit.md matrix + repair ledger | build fixes by root cause group, minimal diffs, re-runs failed tests, regression on working features |
| functional-audit → orchestrator | five verdicts (visual/functional/database/backend/e2e) | delivery gate fails unless FUNCTIONAL = pass, independent of the visual gate |
| motion-engine → build | motion inventory + parity report | build replicates captured timings/easing/stagger with the project's existing stack; discrepancies fixed then re-tested frame-by-frame |
| motion-engine → orchestrator | MOTION GATE status | delivery fails while important observable animations are unreplicated and undocumented |
| any → orchestrator | stage summary | orchestrator updates pipeline state and decides next stage |

## Stage gating rules

- Stage 7 (reconstruction) may not start until stages 3–6 outputs exist and
  every `(implied)/(guessed)` evidence row has been re-captured or gated.
- Stage 10 runs even when the build feels done — self-assessment is not
  verification.
- Stage 12 delivery may not claim a screen is done unless its row in
  `screen-inventory.md` says `verified` with evidence links.

## Two-stage operation (strict phase gate)

The pipeline runs in two separate, explicitly separated stages:

1. **Phase 1 — Complete replication** (phases 01–15): reconstruct the
   original application with all original assets, complete observable
   visual and functional behavior, interaction tests, visual comparison,
   final audit. Phase 1 completion additionally requires the **functional
   audit** with counts (discovered / implemented / simulated-and-disclosed /
   tested / partial / inaccessible — from actual test runs) and the
   simulation disclosure. Deliver and **ask the user to validate**.
2. **Transition gate**: Phase 2 (brand asset integration) starts **only
   after the user explicitly approves the transition** — never automatically,
   never "while we're at it". The approval is recorded as
   `approvals/resolved/PHASE2-GATE.md`.
3. **Phase 2 — Brand integration** (phases 16–21, `engines/brand-integration`):
   replace only user-approved mappings; structure, navigation, components,
   and behavior unchanged; originals backed up and reversible; full
   regression before delivery.

State which phase is running in every report. A Phase 1 deliverable never
contains replaced brand assets; a Phase 2 deliverable always contains the
Phase 1 artifacts plus the brand ledger and regression report.

## Resume behavior

If `.replica/` already exists, this is a continuation, not a fresh run:

1. Read `reports/` newest-first for the last completed stage.
2. Read `lessons.md` and apply named mitigations.
3. Read `approvals/pending/` — resolve gates with the user first.
4. Confirm with the user: continue from stage N, or re-run a stage?

Never silently restart completed stages; never continue on top of approvals
that are still pending.

## Iteration-delta mode

When the user reports drifts on a previous iteration ("the hero is still
wrong"), the mode is fix-up, not rebuild:

1. Tag every feature of the previous output as `keep` or `fix` (in
   `reports/iteration-delta.json`).
2. Touch only `fix` items. Every line changed in a `keep` block is a
   regression risk.
3. Before declaring done, regression-check all `keep` items against the
   previous captures.
4. Document any deliberate downgrade with a reason.

## Scope negotiation

At kickoff, propose the slice: "all of Notion" is not a project; "Notion's
pages, blocks and sharing" is. Default to the core loop — the one flow users
pay for. Record scope, platform, and target stack in
`.replica/plan/scope.md` before stage 1 runs.
