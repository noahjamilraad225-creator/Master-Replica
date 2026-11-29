# Core: Pixel Fidelity — measurement standards

Fidelity claims need measured evidence. This file defines how values are
captured, compared, and what thresholds count as "matching".

## Measurement priority (never guess)

1. **Computed styles** from the rendered reference (highest authority) —
   `getComputedStyle` dumps per section, saved to `.replica/source/`.
2. **Design-file exports** the user provides (Figma tokens, asset catalogs).
3. **Eyedropper / pixel measurement** from screenshots — only when 1–2 are
   impossible; round to sensible values and mark the row `(eyeballed)`.
4. **Never** infer a value from context ("pink background, so the title must
   be white" is exactly the failure this rule exists to prevent).

Values are read from `.replica/plan/design-tokens.json` during the build —
the file is the single source of truth, not your memory of the screenshot.

## Capture parity rules

- Identical viewport dimensions between reference and clone captures
  (default set: 1440, 768, 375 for web; platform-native sizes otherwise).
- Same device pixel ratio handling: `imgdiff.py` scales to a common width,
  so retina vs non-retina compares fine — but keep raw captures at native DPR.
- Full-page captures require a pre-scroll to trigger lazy content, then a
  settle wait before capturing.
- Per-section captures (element bounding boxes), not just full-page strips —
  per-section diffs are the ones that actually localize drift.
- Capture every interactive state that exists: hover, focus, scroll-morphing
  nav, open dropdown/modal, loading, empty, error. A state you did not
  capture is a state you will not build.

## Thresholds

| Property | Match condition |
|---|---|
| Color | token match, or normalized `rgb()` delta ≤ 2 per channel |
| Typography | family, weight, size, line-height exact; letter-spacing exact |
| Spacing (padding/margins/gaps) | exact, or within ±2px / ±5% of measured |
| Container width | within ±5% of measured reference width — never a defaulted 1200px |
| Radius / shadow | exact string match from computed styles |
| Layout (imgdiff layout mode) | ≥ 90 matches, ≥ 75 close, ≥ 50 partly, else different |
| Pixel regression (clone vs clone) | `imgdiff --mode pixel --fail-under 95` |

`style-diff.json` empty at sampled selectors + per-screen imgdiff scores =
evidence. "Pixel-perfect" may only be claimed with these receipts; otherwise
say "close visual match".

## Layout primitive fidelity

If the reference uses CSS Grid, do not reimplement with flexbox + nth-child
hacks. Match the primitive (grid vs flex, fixed vs sticky), the DOM structure
for complex components (cards/forms/nav/footer: sibling order, absolute
positioning of badges, label/input/helper relationships, full select-option
lists), and pseudo-elements (`::before`/`::after` backgrounds, masks,
static gradient geometry — read `animation` and `animationName`: if both are
`none`, the effect is static; do not invent motion).

## Animation fidelity

Full motion discovery, time-based evidence capture (WAAPI
`getAnimations()`, multi-frame screenshots), the motion inventory and
frame-by-frame parity testing are owned by `engines/replica-motion-engine`
— read it before reconstructing any animation. The rules here remain
binding: capture animation properties from computed styles — not guessed
from a still frame; path-flowing pulses are `stroke-dashoffset` animations,
not opacity blinks; a computed `animation: none` + `animationName: none`
means static — never invent motion. If an animation cannot be replicated,
keep the asset and gate to the user; never approximate with an invented
easing.

## Environment vs reconstruction errors

A diff shows *that* pixels differ, not *why*. Before fixing anything,
separate environment-caused differences from actual reconstruction errors:

- **Environment causes** (not errors): OS and browser rendering of the same
  CSS, font rasterization between platforms, device pixel ratio and
  sub-pixel phase, scrollbar styles, font fallback when a file failed to
  load, antialiasing of curves and glyphs.
- **Proofs** (apply before editing code): compare the clone against *itself*
  at a slightly different offset — differences on edges are rasterization,
  not layout; check both sides run the same compositing mode; force a
  repaint and re-capture; verify the same font file actually loaded on both
  sides (a broken `@font-face` falls back silently); compare computed
  styles — if the values are equal and the pixels differ, it is
  environmental; if the computed values differ, it is a reconstruction
  error.
- Record the classification next to each drift in the audit block: an
  environment-labeled difference is documented as a known limitation, never
  "fixed" by changing the reconstruction away from the reference.

## Platform note

Web thresholds apply to web. Native platforms (iOS/Android) use their own
point/pt systems and rendering; compare at native scale with platform tools
(screenshots from simulator/emulator, Xcode previews, Layout Inspector)
rather than web pixel math. Same standard — measured evidence — different
instruments.
