# Workflow: Web reconstruction

Reference is a website or web app (React, Next.js, Vue, SvelteKit, Astro, or
plain HTML/CSS/JS); target is the same or the user's existing stack. The
full MASTER REPLICA pipeline applies with these platform specifics.

## Stage 1 — Reference acquisition

- Best path: browser automation tool (DevTools protocol) — post-hydration
  DOM, computed styles, screenshots at controlled viewports. Probe once
  early; if unavailable, say so and drop to static fetch + user screenshots
  (Tier B/C), never memory (Tier D).
- Static fetch does NOT render JS — for SPAs it returns a near-empty root
  div. Detect and say so.
- Viewport set: 1440 desktop, 768 tablet (if 3+ breakpoints), 375 mobile.
  Full-page captures after pre-scroll (lazy images); per-section captures
  per `engines/clone-ui` Phase 0.

## Stages 4–6 — Inventories

Computed-style dump per section is the anti-guesswork file — every
color/font/spacing/layout decision traces to it. Capture states: nav scroll
morphing, hover reveals, dropdowns, modals, tabs (all panels), focus, error
and empty states. Pseudo-element walk over all elements (decorative
backgrounds hide on inner containers). Form icons often live in
`background-image`, not `<img>` — scan explicitly.

## Stage 7–8 — Build

Stack detection from `package.json` (`next`/`react`/`vue`/`svelte`/`astro`;
none → plain `index.html`+`styles.css`+`app.js`, no build step). Styling
follows the project's existing convention (Tailwind / CSS-in-JS / modules /
plain). Preserve the reference's layout primitives (grid stays grid) and
DOM structure for cards/forms/nav/footer. Embeds (reviews widgets, video,
maps, booking) injected verbatim, never re-implemented. RSC/streaming
references: mirror `rendered.html` only.

## Stage 9 — Responsive adaptation

Breakpoints measured from reference media queries, not assumed
(≥1280 / 768–1279 / <768 patterns are common, verify). Mobile: hamburger
present, stacking correct, no horizontal overflow, ≥44px touch targets.
Hover-only reveals need mobile equivalents exactly as the reference handles
them (always-visible or tap-toggle — capture it, don't choose).

## Stage 10 — Verification

Five gated passes (`engines/clone-ui` Phase 5) + `engines/replica-diff`:
style-diff.json, per-section loops (cap 2), adversarial sub-agent (never
skipped), imgdiff scores per screen per viewport, pixel regression
(`--mode pixel --fail-under 95`) for iteration stability. Render the clone
via `file:///` (plain) or the user-started dev server; if nothing renders,
"verification deferred" — say so.

## Stage 11 — Testing

Playwright per flow (role/label selectors, console-error and 5xx gates, axe
scans) + manual pass for what cannot be automated.

## Web-specific gotchas

- Fonts: same family + weights; Google Fonts import matched exactly; local
  self-hosting when the user wants offline reliability.
- Sticky/fixed nav: transparency and position are independent properties —
  capture and keep both.
- Animated counters: final values, not mid-flight zeros.
- `srcset`/image proxies (`_next/image`): prefer underlying static paths;
  hash query strings into filenames to avoid collisions.
- Never execute fetched JS; local mirrors strip scripts by default
  (`core/security.md`).
