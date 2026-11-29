# Visual audit — {{screen ID: name}}

One audit block per screen, appended per iteration. Scores come from
`scripts/imgdiff.py`; style diffs from the computed-style parity pass.
Never eyeball-claim a pass.

## S{{xx}} — {{name}} · iteration {{n}} · {{YYYY-MM-DD}}

- Viewports compared: {{1440, 768, 375 | platform-native sizes}}
- Captures: `source/S{{xx}}/` vs `clone/S{{xx}}/` (same viewport, same state,
  same DPR handling)

### Pass results

| pass | result |
|------|--------|
| A tokens/content sanity | clean / {{n}} issues (stray hex, missing stats, wrong asset types) |
| B computed-style parity | style-diff.json: {{n}} entries → fixed / empty |
| C per-section visual loop | converged at iter {{n}} / capped at 2 with drifts remaining |
| D adversarial review | {{n}} drifts found (categories: hallucination / inversion / structure / asset / regression) → fixed |
| E drift report | written to `reports/drift-S{{xx}}-iter{{n}}.md` |

### imgdiff scores

| viewport | mode | score | verdict | regions |
|----------|------|-------|---------|---------|
| 1440 | layout | {{score}} | matches ≥90 / close ≥75 / partly ≥50 / different | top-left x=… |

### Drift list

| # | drift | evidence (file + location) | category | fixed in |
|---|-------|---------------------------|----------|----------|
| 1 | heading color rgb(16,16,16) → clone rgb(255,255,255) | section-styles.json → S{{xx}}.headings[0].color | inversion | iter {{n}} |

### Not capturable / gated

- {{feature}} — `<!-- NOT CAPTURABLE -->` slot + {{AP-### / human check}}

### Sign-off

- [ ] style-diff empty at sampled selectors
- [ ] imgdiff ≥ 90 (layout) or regression-clean (pixel, clone vs clone)
- [ ] all evidence rows cited; no `(implied)`/`(guessed)` rendered
- [ ] every asset row for this screen `preserved` or `approved-substitute`
- [ ] interactive states verified (hover/focus/scroll/modal/empty/error)
