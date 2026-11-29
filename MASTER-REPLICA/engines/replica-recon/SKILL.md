---
name: replica-recon
description: Engine — full application reconnaissance. Sources table, scope, screen inventory, user flows, component list, inferred data model, feature matrix, asset identification pass, and honest out-of-scope listing. Used for stages 2, 3, 4, 6 of the MASTER REPLICA pipeline.
---

# Engine: replica-recon — reconnaissance

Everything downstream builds from what this engine writes. A bad recon means
a bad reconstruction — take the time. Output lands in `.replica/plan/` using
`templates/screen-inventory.md`, `templates/component-inventory.md`, and
`templates/asset-inventory.md`.

## The rules, before anything else

- **Authorized access only** (`core/security.md`): public sources and the
  user's own account; never another account, never a paywall bypass.
- **Reading, not scraping** — human speed, user present.
- **No private implementation** — no reading JS bundles to copy logic, no
  binary decompilation, no endpoint copying from network logs. Public API
  docs are fine.
- **Reference captures are reference** — they live in `.replica/source/` and
  are compared against, never shipped as-is into code.

## Step 1 — Scope

Agree (or propose and confirm): which app and platform; which slice ("all of
X" is not a project — default to the core loop, the flow users pay for); who
it is for; the user's rights over interface + assets (record in
`plan/scope.md`).

## Step 2 — Sources table

A row per source, with URL, in value order: help center/docs (most complete
feature list), pricing page (what they gate = what matters), changelog, app
store listing (screenshots of every key screen), public walkthrough videos
(real flows click-by-click), marketing site, the user's own account (the
real thing, driven by the user), public API docs (data model almost free).

## Step 3 — Screen inventory

`templates/screen-inventory.md`: stable IDs (S01…), route or navigation
path, purpose, key components, **states seen** (empty, loading — skeletons
or spinners, filled, error, permission denied, long content, mobile width).
A state not recorded is a state not built.

## Step 4 — User flows

F01, F02…: goal + screens traversed + happy-path click count (the number to
beat) + edge cases (no slots this week, time zone differs, slot taken
mid-form, back button, refresh, expired session).

## Step 5 — Components

Every repeated UI part → `templates/component-inventory.md`: variants,
states, which screens. This feeds replica-design.

## Step 5b — Interaction & behavior discovery (behavioral engine)

Inspect **every accessible interactive element** — buttons, links, logo
navigation, main and secondary navigation, dropdowns, search fields and
suggestions, filters, sorting, product cards and galleries, forms, modals,
tabs, accordions, pagination, load-more, cart actions, favorites,
login/registration, mobile navigation, footer links, back buttons, floating
actions, hover, keyboard, and touch interactions.

**Do not assume an element is functional because it looks interactive —
test it** (browser automation: click it, hover it, focus it, key through
it). Capture every element in **all its states**: hover, focus, active,
disabled, loading, plus its empty/error results. Record each into
`templates/interaction-inventory.md`: element ID, screen, type, initial
state, action, original behavior, reference classification, navigation
destination, state changes, URL changes (incl. history behavior), loading
behavior, error behavior, confirmation, evidence (file + location). Classify
each result `confirmed` / `inferred` / `unavailable` — a `confirmed` row
cites its evidence.

Also produce the **audit set** (complete application audit):

- **Navigation graph** — every navigation path: logo→home, menus and
  submenus, breadcrumbs→correct parent, product→detail, back-button
  behavior, browser history push/replace, mobile nav. State-reset behavior
  is recorded where the reference has it.
- **State inventory** — selected category, query, filters, sorting, cart,
  quantity, variant, favorites, open menus, active tabs, modal state, auth
  where testable — each with its persistence after navigation / refresh /
  reopen (only evidence-backed persistence is reproduced later).
- **User journey map** — the important multi-step journeys (J01…) later
  automated by replica-test.
- Inspect header, main content, sidebars, footer, every secondary section,
  and the **entire scrollable page** — not just the first viewport. Explore
  all menu states.

**Interaction Discovery — beyond buttons.** Interactive elements are not
limited to things shaped like buttons: text links · **images with click
handlers** (posters, product images) · **clickable cards and entire
clickable sections** · navigation elements · menus · dropdowns · tabs ·
accordions · carousels · sliders · search controls · filters · pagination ·
modal triggers · floating action buttons · custom interactive components ·
keyboard-accessible controls · gesture-based controls. Discover them from
semantic HTML, accessibility information (accessible names, roles), DOM
event listeners where available (DevTools getEventListeners / code
inspection), application routing, and **observable behavior**. Cursor
styles, hover changes and pointer affordances are *hints*, not proof:
**verify by actually clicking** — and do not classify every image as
clickable; an image is interactive only when it demonstrably performs an
action. For every element record its visible label AND its accessible name
(they differ more often than expected), its trigger, and the expected vs
actual destination/state — clicking a poster must open the corresponding
detail page, clicking a category must show that category.

If any screen or feature remains inaccessible, say so — **never claim
complete exploration**.

## Step 6 — Asset identification pass (stage 6)

Walk every inventoried screen and list every original asset: photographs ·
hero images · background images · product images · posters · illustrations ·
logos · icons · SVGs · **videos and video posters** · **image galleries** ·
**thumbnails** · **decorative graphics** · animated visual assets · favicons
→ `templates/asset-inventory.md` with retrieval method per
`core/asset-preservation.md`'s ladder. Discover from source URLs, image
metadata (natural dimensions), DOM references, **CSS backgrounds**
(`background-image` on any selector — the pseudo-element walk already
covers these), and accessible asset directories. Anything unretrievable
opens an approval gate **now**, not during the build.

## Step 7 — Inferred data model (app reconstructions only)

Entities, fields, relationships — each with evidence (screen IDs, help
articles) and a confidence label. Mark guesses as guesses.

## Step 8 — Feature matrix

Write `.replica/plan/features.csv`:

```
feature,area,priority,original,clone,notes
Sign up with email or Google,onboarding,must,yes,no,
```

Priority: must / should / could. `clone` starts `no`, filled during build,
scored by replica-diff. Columns must match exactly (`parity.py` enforces).

## Step 9 — Out of scope, honestly

Skip rows with reasons: licensed content (a music catalogue), other users'
data / the network, partner deals, hardware, regulated licences. "Reconstruct
an app" means the features and flows — not what the app owns.

## Step 10 — Size it

Screens, flows, entities, hard parts (realtime, sync, payments, calendar or
email integrations, offline). Size: S / M / L / XL. No promises of a perfect
clone.

## Output

Filled inventories + **interaction inventory + navigation graph + state
inventory + journey map** + `features.csv` + `plan/scope.md`, then a
five-line summary: core loop, screen & interaction counts, the three
hardest parts, what is out of scope, and which stage is next (architect for
app rebuilds, design for visual rebuilds).
