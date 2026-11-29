# Asset fidelity report — {{app}} · {{YYYY-MM-DD}}

Produced by `engines/replica-diff` (Step 4b) during phase 12/14 — feeds the
VISUAL GATE. Every discrepancy row carries evidence (screenshot, failed
request, hash comparison). Policy: `core/asset-preservation.md` — Phase 1
never substitutes originals; Phase 2 only via approved mappings.

## Counts

| metric | count |
|--------|-------|
| total assets discovered | {{n}} |
| EXACT_MATCH | {{n}} |
| AUTHORIZED_EQUIVALENT | {{n}} |
| REPLACEMENT (reason documented) | {{n}} |
| MISSING (gate if identity-critical) | {{n}} |
| UNVERIFIED | {{n}} |
| broken images (failed requests / 404) | {{n}} |
| incorrect crops / proportions / distortion | {{n}} |
| low-resolution or blurry | {{n}} |
| content mismatches (poster ↔ wrong movie, photo ↔ wrong product) | {{n}} |
| duplicate images where the reference differs | {{n}} |
| incorrect loading behavior (lazy/eager, responsive variants) | {{n}} |
| visual inconsistencies across pages (typo/color/spacing/radii/shadows) | {{n}} |
| corrections completed (re-tested) | {{n}} |
| remaining issues | {{n}} |

## Discrepancies

| ID | asset / page | issue | category (quality / content / consistency) | evidence | fix applied | re-tested |
|----|--------------|-------|---------------------------------------------|----------|-------------|-----------|
| AF01 | A07 / S03 | product photo shows wrong product | content | shot-s03-card-07.png | corrected mapping | ✓ PASS |

## Global visual consistency findings

| # | pages compared | inconsistency | evidence | reproduced reference inconsistency? (yes → keep / no → fix) |
|---|----------------|---------------|----------|--------------------------------------------------------------|
| VC01 | S01 vs S05 | card radius 12px vs 8px | computed styles dump | {{yes → the reference differs there / no → fixed}} |

## Verdict

- Asset fidelity: {{pass / partial / fail}} — {{basis}}
- Global visual consistency: {{pass / partial / fail}} — {{basis}}
- Remaining issues with severity and recommended action: {{…}}
