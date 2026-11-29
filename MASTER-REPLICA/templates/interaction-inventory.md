# Interaction inventory — {{app}}

Every interactive element, tested — **never assumed functional because it
looks interactive**. One row per element per observable action. IDs stable
(I01…). Feeds replica-build (implementation) and replica-test (regression).

| ID | screen | element (C-ID / selector) | type | visible label & accessible name | initial state | user action | original behavior (expected) | reference classification | reconstructed behavior | nav destination (expected → actual) | state changes | URL change | loading / error behavior | confirmation | evidence | impl. status | test status |
|----|--------|---------------------------|------|----------------------------------|---------------|-------------|------------------------------|--------------------------|------------------------|--------------------------------------|---------------|------------|--------------------------|--------------|----------|--------------|-------------|
| I01 | S02 | C03 buy button | button | "Buy now" / "Acheter maintenant" | enabled | click | product added, cart badge +1 | confirmed | adds product, badge +1, toast | — → — | cart count | — | instant / inline error | toast + badge | source/S02/dump.html:44 | implemented | passed |

The element column covers non-button interactives too: clickable images,
posters, cards and full sections (interaction source: handler inspected,
semantic role, or observed behavior — verified by actually clicking, never
assumed from cursor/hover hints).

- **reference classification**: `confirmed` (behavior directly observed on
  the reference and reproduced) · `inferred` (implemented from available
  evidence, not fully verified against the original) · `unavailable`
  (could not be inspected — documented, never invented).
- **evidence** cites the capture or dump that proves the original behavior
  (file + location). A `confirmed` row without evidence is not confirmed.
- **impl. status**: `implemented` (genuinely functional) ·
  `implemented-over-sim` (functional over a **disclosed local simulation**)
  · `partial` · `inaccessible` (blocked, documented — never invented). A
  simulated interaction must state what is simulated and why, in the
  delivery report. **Never invent backend behavior, search results, or
  successful transactions.**
- **test status** is the actual test result: `passed` · `failed` (bugs.md
  ref) · `blocked` (unavailable dependency/permission) · `needs-review`
  (expected behavior indeterminable — ask if blocking) · `not tested`.
  Full matrix with suggested corrections lives in
  `templates/functional-audit.md` (engine `replica-functional-audit`).

- **actual reference result** is classified: `confirmed` (observed),
  `inferred` (labeled), `unavailable` (documented — e.g. backend not
  observable). Never claim a backend is connected when only a local
  simulation exists.
- **impl. status**: `implemented` (genuinely functional) · `implemented-over-sim`
  (functional over a **disclosed local simulation**) · `partial` · `inaccessible`
  (blocked, documented — never invented). A simulated interaction must state
  what is simulated and why, in the delivery report.
- **test status**: `passed` · `failed` (bugs.md ref) · `not tested`.
- URL change includes query params and history behavior (does Back return
  to the filtered list? does the reference push or replace?). Deep links:
  opening a state URL directly (filtered list, product, cart) must land in
  the observed state.

## Element classes to sweep on every screen (Module 1A)

Buttons and clickable text · logo + home navigation · header/footer links ·
nav bars + dropdown menus · search bars + search icons · categories and
subcategories · product cards and product images · filters, sorting
controls, pagination · tabs, accordions, expandable sections · forms,
inputs, selectors, checkboxes · login, registration, password recovery ·
add-to-cart and buy-now · cart and quantity controls · favorites and
wishlist · product variants, sizes, colors · modals, popups, notification
controls · breadcrumbs and back-navigation · mobile navigation and
responsive menus · floating buttons · internal **and** external links ·
hover/keyboard/touch interactions (Enter, Space, arrows, Escape, Tab;
swipe, long-press) — captured in **every element state**: hover, focus,
active, disabled, loading, plus the element's empty/error results.

**Do not stop at the first visible screen** — scroll the entire page and
inspect every section.

## Navigation requirements (Module 1C)

- Logo → homepage. Home item → homepage. Breadcrumb parent → correct parent.
- Category click → the corresponding category. Product click → the
  corresponding product. **Never a generic page.**
- Menus open and close correctly; mobile navigation reproduces the
  reference behavior; back buttons and browser history behave as observed.
- Preserve state-reset behavior where the reference has it (e.g. filters
  reset when entering a category from the menu).

## Search requirements (Module 1D)

Field activation · Enter-key behavior · button behavior · autocomplete /
suggestions · result pages · matching logic (what matches: title? tags?
partial words?) · empty results · search history if observable · filters
applied to results · query persistence. The reconstructed search returns
**corresponding results from an equivalent authorized dataset** — never a
decorative box, never arbitrary results. If the original backend is
inaccessible, reproduce the observable matching logic over authorized data
and document the difference.

## Categories & products (Module 1E)

Category/subcategory navigation, category-specific products, ordering,
product cards, details, variants, image galleries, price display,
availability states, related products, filters — each click resolves to the
matching content.

## State management (Module 1F)

Inventory every observable state: selected category, search query, selected
filters, sorting preference, cart contents, quantity, selected variant,
favorites, open menus, active tabs, modal state, auth state where testable.
**Test persistence after navigation, refresh, and reopening** — reproduce
only persistence backed by evidence (sessionStorage vs URL params vs
nothing).

## Combination journeys (Module 1G)

Test combinations, not isolated actions — each becomes a numbered journey
(J01…) with an automated test in replica-test:

```
J01: open category → apply price filter → change sorting → open product →
     return to category → verify filter + sorting persistence
J02: search product → open result → add to cart → change quantity →
     return to shopping → verify cart state
```
