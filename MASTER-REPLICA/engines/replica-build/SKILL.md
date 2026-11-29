---
name: replica-build
description: Engine — reconstructs the interface screen by screen from the recon map and design tokens. Shell first, core-loop vertical slice, then every screen with all its states, original assets preserved, feature matrix ticked as it goes, one capture per screen for diff. Used for stages 7 and 8 of the MASTER REPLICA pipeline.
---

# Engine: replica-build — reconstruction

Reads `.replica/plan/` (inventories, tokens, architecture, evidence). Writes
code, `.replica/plan/build-log.md`, clone captures for replica-diff, and
updates `features.csv` (`clone` column).

## Code provenance

Write every line of code fresh, from the evidence and specs. Do not paste
minified production bundles, proprietary logic, or private backend code
(`core/security.md`). Reproducing the **observable** DOM structure for
fidelity is expected (clone-ui rule 8 — card sibling order, badge
positioning, form relations); copying protected implementation is not.

**Tokens only.** No raw hex or pixel values in components; a missing value
gets added to `design-tokens.json` first, with its evidence.

**Assets:** originals only, per `core/asset-preservation.md`. Every asset
referenced must have status `preserved` or `approved-substitute` in the
inventory. An `approval-pending` asset pauses its screen, not the pipeline.

## Step 1 — The shell

Routing for every screen in the inventory (stubs fine), layout (nav, header,
sidebar) matching the reference's actual structure, tokens wired in,
primitives from replica-design, seed data so screens show something real.
Commit.

## Step 2 — The vertical slice

The core loop end to end before anything else. Ugly is fine; working is the
point. If the data layer is not built yet, use seed data behind the same
function signatures the architecture defines, so swapping the real layer in
changes no screen code.

## Step 3 — Screen by screen (in architecture order)

Per screen:

1. Read its inventory row: purpose, components, states, flows through it.
2. Look at the reference captures for layout and hierarchy.
3. Build with the primitives and **verbatim content** — no invented text;
   non-capturable content ships as an empty slot + `<!-- NOT CAPTURABLE -->`.
4. **Every state**: empty, loading (skeletons if the reference uses
   skeletons), filled, error, permission denied, long content (a
   60-character name), mobile width.
5. Basics every time: semantic HTML, labeled inputs, keyboard reachable,
   visible focus, alt text on meaningful images.
6. Set matching `features.csv` rows to `yes` or `partial` (+ note).
7. Capture at the same viewport and state as the reference into
   `.replica/reports/clone/S{{xx}}.png` for replica-diff.
8. One commit per screen: `build: S{{xx}} {{name}}`.

## Definition of done, per screen

- [ ] every state from the inventory, plus empty, error, loading
- [ ] works at 390px and 1440px (or platform-native equivalents)
- [ ] keyboard-only can complete the flow
- [ ] no console errors
- [ ] all referenced assets preserved (inventory status check)
- [ ] evidence cited for every non-obvious value
- [ ] `features.csv` updated; capture saved for diff

## Step 4 — The build log

`plan/build-log.md`, one line per screen: ID, date, done/partial, what is
missing, what was harder than expected. When a feature is bigger than it
looked, say so — in the log and to the user. Never quietly ship half.

## When stuck on how something behaves

Go back to the reference as a user: its help article, public walkthrough,
the user's own account. Do not dig into its code or network calls. Then
build your own version of the behavior.

## Behavior replication (not just screens)

The reconstruction reproduces the **user-facing experience**, wired to the
interaction inventory. Every detected element behaves as the reference does:

- **Navigation resolves correctly** — logo→homepage, category→the
  corresponding category, product→the corresponding product, breadcrumbs→
  the correct parent. **Never redirect buttons to the homepage or a generic
  page.** Back/forward and browser history behave as observed; menus open
  and close correctly; mobile navigation mirrors the reference; deep links
  (a filtered list's URL, a product, the cart) land in the observed state.
- **Search is fully functional** — field activation, Enter and button
  behavior, autocomplete/suggestions, result pages, the observed matching
  logic over an **equivalent authorized dataset**, empty/no-results/error
  states, query persistence, filters applied to results. Never a decorative
  box, never arbitrary results.
- **Filters genuinely change results** — selected filters apply, multiple
  filters combine when the reference supports it, results update, and
  clearing/resetting works as observed.
- **Sorting** uses the correct criterion per option.
- **Product cards → detail** — the matching product, not a placeholder.
- **Product page** — image galleries, variant/size/color selection, quantity;
  price and availability update when the original updates them.
- **Cart** — adds the correct product, updates quantities, removes,
  recalculates totals, and persists when the reference persists.
- **Forms** — accept and validate inputs, show the observed success, error,
  and validation feedback; submission behaves as observed when the required
  service is available.
- **Menus open and close** with the original behavior (animation, position,
  state reset where observed).
- **Shared state stays consistent across pages when the reference
  demonstrates it** — header cart counter, badges, favorites across cards
  and detail pages, auth-aware navigation. Persistence is only reproduced
  where evidenced (URL params, session storage, or none); never imposed
  where the original has none.
- **Images load exactly as the reference does** — lazy/eager per the
  original, responsive variants (srcset/sizes) matching the original's
  breakpoints, object-fit and object-position verbatim from the asset
  inventory, and only local paths to the preserved original files
  (`core/asset-preservation.md`) — never a visually similar substitute
  when the original is accessible and authorized.

These are examples, not the list: **every** interaction discovered in the
inventory reproduces its observed behavior — the principle applies
universally, including hover/focus/active/disabled/loading element states.

## Simulation disclosure policy

If the reference relies on a private backend, inaccessible API, or
unavailable auth service:

1. Identify what is actually observable.
2. Reproduce the observable behavior over authorized data and services.
3. Where a local simulation is needed, implement it **and label it**: the
   interaction inventory row gets `implemented-over-sim`, and the delivery
   report explains exactly **what is simulated and what is genuinely
   functional**. No fake success messages, no arbitrary results, no
   decorative interactions passing as real.
4. Never claim an inaccessible backend has been replicated.
5. An interaction that cannot be understood or reproduced reliably is
   **asked about**, not invented.

## Iteration-delta mode

On fix-up runs, read the previous drift report first: tag `keep`/`fix`, touch
only `fix`, regression-check keeps before declaring done
(`core/orchestration.md`).

## Output

Screens built, feature matrix updated, captures saved, summary: screens done
of total, must-haves done of total, what is next → replica-diff.
