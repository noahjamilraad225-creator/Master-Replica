---
name: replica-motion-engine
description: Engine — faithful animation and motion reconstruction. Discovers every observable animation on every page (entrance/exit, scroll-triggered, hover, click, parallax, sticky behavior, carousels, counters, micro-interactions, SVG, CSS, JS-driven, canvas/WebGL when observable), captures time-based motion evidence (WAAPI getAnimations, computed animation/transition properties, multi-frame screenshots), writes a structured motion inventory with CONFIRMED/INFERRED/UNAVAILABLE confidence, reconstructs motion with the project's existing stack, and runs motion parity testing frame-by-frame. Feeds the MOTION GATE and the motion parity report.
---

# Engine: replica-motion-engine — motion replication

**A static screenshot does not describe the complete design.** The page's
observable motion is part of the reference: entrance and exit, scroll
triggers, hovers, transitions, parallax, sticky behavior, carousels,
counters, micro-interactions. This engine discovers, measures, specifies,
reconstructs and verifies it — never invents precise animation values that
cannot be observed (confidence `CONFIRMED` / `INFERRED` / `UNAVAILABLE`
like every other evidence in the pipeline).

## 1 — Automatic animation discovery

Inspect every accessible page and identify: page entrance/exit · section
entrance · scroll-triggered · hover · click · button transitions · card
animations · image animations and reveal effects · text animations ·
navigation transitions · modal animations · dropdown animations · loading
animations · background animations · parallax · sticky element behavior ·
carousel transitions and sliders · animated counters · micro-interactions ·
animated icons · SVG animations · CSS animations · JS-driven animations ·
canvas/WebGL **when observable**. The existing `behaviour-probe.mjs`
(replicate-ui) already lists what animates on its own and on hover — this
engine goes further and measures.

## 2 — Motion evidence capture (time-based)

Browser automation with time-based observation. For each animation collect:
initial state · intermediate states · **final state** · trigger · duration ·
delay · easing curve · direction · movement distance · scale changes ·
rotation · opacity changes · transform properties · scroll position ·
viewport dimensions · animation sequence · stagger timing · repetition
behavior.

Techniques (Playwright, in-page evaluation):

- **WAAPI inventory**: `document.getAnimations()` — each animation exposes
  `effect.getTiming()` / `effect.getKeyframes()`: duration, delay, easing,
  iterations, fill, direction, and the exact keyframes. Group by target
  element. This is the single fastest complete inventory for CSS
  animations, transitions and JS-driven WAAPI animations alike.
- **CSS properties** when WAAPI does not surface a style: computed
  `animationName/Duration/TimingFunction/Delay/IterationCount/Direction/
  FillMode` and `transitionProperty/Duration/TimingFunction/Delay` per
  element (the existing pseudo-element capture already reads
  `animation`/`animationName` — extend it with the full timing set).
- **Multi-frame capture**: never compare only beginning and end. Freeze an
  animation at arbitrary progress with negative animation-delay
  (`animation-delay: calc(-0.5 * var(--dur))` with
  `animation-play-state: paused`) or take sequential screenshots across
  the duration (5–10 frames); scroll-triggered effects: step the scroll
  position and capture per step (snapshot.mjs already records
  scroll-reactive attribute changes down and up — reuse it).
- **Interactive triggers**: dispatch hover/click/focus, then capture
  before/during/after with the same frame discipline.
- **Canvas/WebGL**: observable only — capture frames across time; treat
  recorded frames as reference material, do not hook into the code
  (`core/security.md`).
- Screen recordings where the tooling supports them; otherwise the frame
  series is the recording.

Save evidence under `.replica/source/motion/` as
`{screen}-{component}-{trigger}.frames/` + a `motion.json` per animation.

## 3 — Motion specification (inventory)

Write `templates/motion-inventory.md` → `.replica/plan/motion-inventory.md`.
Each animation: unique ID (M01…) · page and component · trigger · initial
state · final state · timing · easing · delay · direction · sequence ·
responsive behavior · evidence (frames + captured values) · confidence.

**Never invent precise animation values when they cannot be observed.**
If only the end state is observable (a screenshot), the row is `INFERRED`
with what is measurable, or `UNAVAILABLE` with what would be needed — the
affected animation is then an approval-gate question, not a guess.

## 4 — Animation reconstruction

Choose the most appropriate implementation **reusing the project's existing
stack and dependencies** — CSS transitions, CSS keyframes, JS animation,
Web Animations API, the project's existing motion library (Framer Motion et
al. **when already in the project**), SVG animations, scroll-based systems.
Do not introduce unnecessary animation libraries; do not add generic
decorative effects — replicate the original's actual behavior.

The reconstruction preserves: timing · easing · direction · movement ·
stagger · sequence · trigger · scroll behavior · hover behavior · click
behavior · responsive behavior. Known pitfalls stay in force
(`core/pixel-fidelity.md`): path-flowing pulses are stroke-dashoffset
animations, not opacity blinks; a computed `animation: none` +
`animationName: none` means static — never invent rotation.

## 5 — Motion parity testing (MOTION GATE)

Compare original vs reconstructed animations: synchronized screenshots ·
frame-by-frame comparison · screen recordings · animation timing
measurements · position and transform comparison at matched progress
points · visual difference analysis (imgdiff.py per frame).

Identify: missing animations · incorrect timing · wrong easing · incorrect
movement · missing intermediate states · wrong triggers · animation delays ·
abrupt transitions · animation glitches · animations that work only on
certain viewports. Fix discrepancies and **repeat the comparison** — the
parity loop follows the pipeline repair loop
(`DISCOVER → DOCUMENT → RECONSTRUCT → TEST → COMPARE → IDENTIFY → FIX →
RETEST → REGRESSION TEST → VALIDATE`); never mark an animation fixed
without retesting it.

## Output — motion parity report

`reports/motion-parity.md`: animations discovered · reconstructed ·
missing · timing discrepancies · easing discrepancies · trigger
discrepancies · remaining limitations — evidence attached to every row.
This report is the MOTION GATE's input (`SKILL.md` quality gates): the
delivery fails while important observable animations are unreplicated and
undocumented.
