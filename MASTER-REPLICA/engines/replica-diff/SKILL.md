---
name: replica-diff
description: Engine — compares the reconstruction against the reference. Computed-style parity, screenshot diffs (layout and pixel modes), feature parity scoring with the weighted matrix, behavior diff, and an honest verdict report. Used for stage 10 of the MASTER REPLICA pipeline.
---

# Engine: replica-diff — comparison & parity

Three instruments, one honest report. Scripts are std-lib Python, no
installs: `scripts/imgdiff.py`, `scripts/parity.py` (use `python` on
Windows, `python3` on macOS/Linux).

## Step 1 — Computed-style parity (clone-ui Pass B, applied globally)

Run the same `getComputedStyle` payload against reference and clone at the
mapped selectors; literal-diff the JSONs into
`.replica/reports/style-diff.json`. Every entry is objective drift — fix
before screenshotting. Compare normalized values (`#101010` comes back as
`rgb(16,16,16)`); pseudo-elements need their own query.

## Step 2 — Screenshot diffs

Same viewport, same state, same DPR handling per `core/pixel-fidelity.md`.

```bash
python scripts/imgdiff.py .replica/source/S07.png .replica/reports/clone/S07.png --out .replica/reports/diffs/S07.png
python scripts/imgdiff.py a.png b.png --json > .replica/reports/diffs/S07.json   # for parity --visual
```

- **layout mode** (default): edge maps, grid, structure-only, color ignored —
  score ≥90 matches, ≥75 close, ≥50 partly. Regions reported in the
  reference's pixel coordinates, biggest first; height delta reported, not
  hidden.
- **pixel mode** (`--mode pixel --fail-under 95`): exact comparison — for
  regressions (clone today vs clone last week) and for fidelity claims
  against the reference when colors are unchanged.
- Per-section diffs (cropped captures) localize drift that full-page strips
  blur out; record per-section scores in `templates/visual-audit.md`.

## Step 3 — Feature parity

Fill `.replica/plan/features.csv` (`yes` / `partial`+note / `no` / `skip`
+reason), then:

```bash
python scripts/parity.py .replica/plan/features.csv
python scripts/parity.py .replica/plan/features.csv --visual .replica/reports/diffs/*.json --markdown > .replica/reports/parity.md
```

Weights must 3 / should 2 / could 1; partial counts half; `skip` and
added-by-you rows are excluded from the score. Output: score, must-haves
done of total, weakest areas first, missing list in build order. Must-haves
not done ⇒ not shippable, and the report says so.

## Step 4 — Behavior diff

Walk each flow in both the reference (as the user, hand-driven) and the
clone: clicks to finish the core flow, error behavior, what is remembered
between visits. Fewer clicks than the reference is a win. Record each as:
flow / reference does / clone does / fix or keep.

## Step 4b — Asset fidelity & global visual consistency

Beyond layout scores — audit the assets and the cross-page visual identity.

### Image quality audit (at multiple viewports)

Check every reconstructed image for: incorrect proportions · distortion ·
incorrect cropping · blurriness · low resolution · missing images · broken
URLs (failed network requests) · incorrect image loading (lazy/eager vs
reference) · duplicate images where the reference uses different assets ·
incorrect image positioning · wrong responsive image variants · unexpected
stretching · incorrect object-fit behavior · incorrect object-position
behavior. Compare at desktop **and** mobile widths — a crop that looks
right at 1440 can break at 390.

### Content consistency

Verify the image ↔ content association: posters correspond to the correct
movie · product photos to the correct product · titles match their
associated imagery · images appear in the correct sections · galleries
contain the correct images · no unrelated image accidentally reused · no
placeholder remains unintentionally · no image duplicated where the
reference uses different assets. Sweep the **entire application** for
visual and semantic inconsistencies.

### Global visual consistency (all pages together)

Audit typography consistency · color consistency · spacing consistency ·
image treatment · card proportions · section alignment · component
consistency · icon styles · border radii · shadows · responsive layouts ·
visual hierarchy **across pages** — inconsistencies between pages are drift
even when each page matches its own capture. **Never impose a new design
system over the reference** — the reference remains the source of truth;
an inconsistency between two reference pages is reproduced, not "fixed".

### Matching statuses

Per asset, verify the fidelity of what renders: `EXACT_MATCH` (verified by
hash, dimensions, or pixel comparison — never claimed without evidence) ·
`AUTHORIZED_EQUIVALENT` · `REPLACEMENT` (with documented reason) ·
`MISSING` · `UNVERIFIED`. Update `plan/asset-inventory.md` matching-status
columns and generate the report (`templates/asset-fidelity-report.md`).
Fix incorrect assets and rendering issues, then **repeat the comparison**.

## Step 5 — The report

`.replica/reports/parity.md`: overall + feature + per-screen layout scores,
drift list with evidence citations, behavior differences, and a verdict:

- **not verified**: any must-have missing, any open S1/S2 bug, or any
  unexplained drift.
- **close visual match**: all must-haves done, no S1/S2, layout scores ≥75,
  remaining drifts documented.
- **verified fidelity**: layout scores ≥90 per screen, `style-diff.json`
  empty at sampled selectors, pixel regression clean, all assets preserved.

Give honest numbers. A reconstruction at 82% is at 82% — "pixel-perfect"
without receipts is a violation of Law 2, not a marketing line.

## Output

`parity.md`, diff images, `visual-audit.md` blocks per screen, and the top
five things to fix next → replica-build for gaps.
