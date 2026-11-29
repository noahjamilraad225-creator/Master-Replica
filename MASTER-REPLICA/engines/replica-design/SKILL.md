---
name: replica-design
description: Engine — design system extraction and rebuild. Color roles, type scale, spacing, radius, shadows, motion, and component specs with all states, as design tokens sourced verbatim from computed styles, plus the WCAG contrast gate. Used for stage 5 of the MASTER REPLICA pipeline.
---

# Engine: replica-design — design system

Reads `.replica/plan/` inventories and `.replica/source/` captures. Writes
`.replica/plan/design-tokens.json` (from `templates/`), `tokens.css`, the
framework theme mapping (e.g. Tailwind), and component specs in
`templates/component-inventory.md`.

## Law 1 overrides — read before measuring

Under MASTER REPLICA you rebuild the reference's **actual system, verbatim**:

- Original assets are preserved, never replaced by an icon set —
  `core/asset-preservation.md` wins over any "use Lucide/Phosphor instead"
  instinct.
- Fonts: preserve the exact family + weights when open-licensed or
  user-owned. Proprietary and unlicensed → record the observed font, find
  the closest open candidate with comparison evidence, open an approval
  gate. Never silently substitute.
- Brand colors are recorded as the roles they play — including the exact
  values (this skill's product is fidelity, not a rebrand).

## Step 1 — Measure, do not guess

Values come from computed styles (verbatim — `core/pixel-fidelity.md`
priority order), not eyeballing:

- **Color roles**: bg, surface, surface-raised, border, border-input, text,
  text-muted, accent, on-accent, danger, success, warning — plus any
  reference-specific roles. Count how many greys the reference really uses
  (usually 5–7); reproduce that set, no invented steps.
- **Type scale**: sizes, line-heights, weights from computed styles — snap
  only if the reference itself snaps (12/14/16/20/28/40 is common).
- **Spacing**: measured gaps; almost always a 4 or 8 base.
- **Radius, shadow, motion**: capture verbatim strings, including `inset`
  keywords and exact cubic-bezier easings.
- **Layout**: container max width (measured, never defaulted), grid,
  breakpoints, sidebar width, header height.

## Step 2 — Write the tokens

Fill `templates/design-tokens.json` → `.replica/plan/design-tokens.json`.
Generate `tokens.css` as custom properties and map into the framework theme
so components use `bg-surface text-muted`, never raw hex.

Add a `pairs` list for every text/background combination, then gate:

```bash
python scripts/contrast.py .replica/plan/design-tokens.json   # python3 on mac/linux
```

AA is the floor: 4.5:1 body text, 3:1 large text / input borders / focus
rings. Exits 1 on failure — fix it in the tokens, not per component.

## Step 3 — Component specs

One block per component in the inventory (format in
`templates/component-inventory.md`): variants, sizes, every state the recon
saw **plus** focus/disabled/loading/error/empty, tokens used, a11y behavior
(real `<button>`, visible focus, screen-reader labels), used-on screen IDs,
and evidence citations.

## Step 4 — Build the primitives

Build components once, in isolation (a `/design` route or Storybook), before
any screen. Use an accessible base if the stack has one (Radix, shadcn/ui,
React Aria). Screenshot the primitives page — that is the design-system
check, and it becomes the reference for per-component diffs later.

## Output

`design-tokens.json` (provenance + confidence filled), `tokens.css`, theme
mapping, component specs, primitives built, contrast report with zero AA
failures. Next: replica-architect (app rebuilds) or replica-build.
