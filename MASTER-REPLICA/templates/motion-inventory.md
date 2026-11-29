# Motion inventory — {{app}} · {{YYYY-MM-DD}}

Every observable animation, measured — never invented. Confidence:
`CONFIRMED` (values captured from WAAPI/computed styles + frames) ·
`INFERRED` (partial observation, labeled) · `UNAVAILABLE` (cannot be
observed — what would be needed is stated; gate if the animation matters).

| ID | page / component | trigger | type | initial state | final state | duration | delay | easing | direction / distance | scale / rotation / opacity | sequence & stagger | repetition | responsive behavior | evidence | confidence |
|----|------------------|---------|------|---------------|-------------|----------|-------|--------|----------------------|----------------------------|--------------------|------------|---------------------|----------|------------|
| M01 | S01 hero | page load | entrance | opacity 0, translateY 24px | opacity 1, translateY 0 | 600ms | 200ms after fonts | cubic-bezier(.22,1,.36,1) | up, 24px | opacity 0→1 | 3 items, 80ms stagger | once | reduced-motion: none | source/motion/S01-hero-load.frames/ | CONFIRMED |

Types to sweep: entrance/exit (page + section) · scroll-triggered · hover ·
click · button transitions · card animations · image reveal · text
animations · navigation transitions · modal · dropdown · loading ·
background · parallax · sticky behavior · carousel/slider transitions ·
animated counters · micro-interactions · animated icons · SVG · CSS ·
JS-driven · canvas/WebGL (observable only).

Evidence format: `.replica/source/motion/{screen}-{component}-{trigger}.frames/`
(frame series + `motion.json` with captured timings from
`getAnimations()` / computed styles).

## Motion parity report (MOTION GATE)

Comparison: synchronized multi-frame captures, timing measurements,
position/transform comparison at matched progress, imgdiff per frame.

| animation | discovered | reconstructed | verdict | discrepancies | evidence |
|-----------|------------|---------------|---------|---------------|----------|
| M01 | CONFIRMED | yes, CSS keyframes | PASS | — | frames matched at 5 progress points |
| M02 | CONFIRMED | yes | FAIL | easing 300ms linear vs 600ms ease-out; wrong trigger (loads on hover) | diff-frames/m02-*.png |

Discrepancy categories: missing animation · incorrect timing · wrong
easing · incorrect movement · missing intermediate states · wrong trigger ·
delay differences · abrupt transitions · glitches · viewport-only failures.

| summary | count |
|---------|-------|
| animations discovered | {{n}} (CONFIRMED {{n}} / INFERRED {{n}} / UNAVAILABLE {{n}}) |
| reconstructed | {{n}} |
| parity PASS | {{n}} |
| parity FAIL (fixed → re-tested) | {{n}} |
| remaining limitations | {{n}} (each with cause) |

Recommendations and gate result: the MOTION GATE passes when every
**important observable** animation is reconstructed and parity-tested
PASS, or documented as a limitation with cause. Never claim perfect parity
while rows remain untested.
