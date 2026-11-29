---
name: replica-test
description: Engine — functional testing of the reconstruction. Test plan per flow with happy paths, edge cases and negative cases; Playwright e2e where possible; manual click-through where not; bug reports with severity, steps, evidence; fix loop. Used for stage 11 of the MASTER REPLICA pipeline.
---

# Engine: replica-test — functional testing

Reads the flows in the screen inventory. Writes `.replica/plan/test-plan.md`,
`.replica/reports/bugs.md`, and e2e specs in the project (`e2e/`).

## The rule

**Test the reconstruction, never the reference.** No load testing, fuzzing,
or scripted hammering of the reference's servers. Using the reference by
hand, as a normal user, to compare behavior is fine.

## Step 1 — The plan

For every flow F01, F02…: happy path (steps + expected end state), edge
cases, negative cases. Run this list against every flow: empty input, very
long input, emoji & accents, two tabs at once, double-click on submit, back
button mid-flow, refresh mid-flow, slow network, offline, expired session,
another user's data (must be invisible), time zones & DST, mobile width,
keyboard only, screen-reader labels. Negative: wrong credentials, declined
card (Stripe test `4000 0000 0000 0002`), permission denied, deleted record.

Number every case: F01-H1, F01-E3, F01-N2.

## Step 1b — Edge-case matrix (by feature domain)

Inspect and reproduce every observable case the reference supports:

| domain | cases to inspect |
|---|---|
| Search | empty search · no matching results · invalid or unusual input · partial queries · suggestions · search loading state · search errors · clearing the query |
| E-commerce | empty cart · unavailable product · out-of-stock · invalid variant · minimum/maximum quantities · removing products · duplicate additions · price and total updates · cart persistence · checkout validation where accessible |
| Forms & auth | empty required fields · invalid email · invalid password · password mismatch · failed submissions · validation feedback · success **and** failure paths · expired sessions · unauthorized access |
| Network & loading | loading indicators · failed requests · interrupted connections · slow responses · empty responses · retry behavior · error recovery |
| Interaction reliability | double-clicks · rapid repeated clicks · repeated form submissions · modal open/close loops · navigating during loading · back/forward mid-navigation |

**Never invent an error state** that cannot be observed or supported by
evidence: every row is classified `confirmed` / `inferred` / `unavailable`
like any interaction, and differences between reference and reconstruction
are documented.

## Step 2 — Automate what you can

Playwright, one spec per flow, against the local dev server with seed data.
Selectors by role and label (`getByRole('button', { name: 'Réserver' })`),
never fragile CSS classes; stable test IDs when available. In every spec:
fail on console errors, fail on any 5xx response, **fail on failed image
requests (broken assets, 404s)**, and an axe scan
(`@axe-core/playwright`) per screen. **Evidence per test**: screenshots at
checkpoints, captured network requests, and console output — they are
stored with the result and are the fastest proof that a button did (or did
not) actually do something. Full application-wide verification (buttons,
forms, database persistence, APIs, auth roles, orphaned routes, coverage
matrix) runs in `engines/replica-functional-audit` after these flow tests.

```bash
npm i -D @playwright/test && npx playwright install chromium
npx playwright test
```

## Step 3 — Click through the rest

What cannot be automated (emails arriving, real OAuth, end-to-end payments,
visual glitches) gets a manual pass. With a browser tool, drive the local
clone and screenshot each step; otherwise hand the user the checklist and
wait for answers.

## Step 4 — Report bugs

Every reproduced bug → `.replica/reports/bugs.md`: ID, severity, exact
steps, expected, actual, evidence.

| sev | means |
|---|---|
| S1 | data loss, security hole, payments wrong, core flow blocked |
| S2 | a feature broken, no workaround |
| S3 | broken with a workaround, or visibly wrong |
| S4 | cosmetic |

Only report what you reproduced; speculation goes in a separate "to check"
list.

## Step 3b — Combination journeys (behavioral regression)

Three mandatory test levels, in order:

- **A. Every interaction individually** — each inventory row gets its own
  check: the action produces the correct visible and functional result.
- **B. Important combinations** — interactions composed together (see the
  examples below).
- **C. Complete user journeys, end to end** — every journey J01… from the
  interaction inventory becomes an automated test:

- Homepage → category → search → filter → product → select variant →
  add to cart → change quantity → navigate away → return to cart →
  **verify the full state chain**.
- Add to favorites → navigate away → return → **verify the favorite state**.
- Menu → subcategory → browser back → **verify the expected page**.
- Submit an invalid form → verify validation → correct inputs → resubmit.
- Category → price filter → sort change → open product → back →
  **verify filter + sorting persistence**.

Each action must produce the correct **visible and functional** result and
application state must stay consistent across the whole journey. A journey
passes when the reconstruction reproduces the reference's `confirmed`
behavior end to end; `inferred` rows are tested against their labeled
expectation and flagged in the report; `unavailable` behavior is not tested
as if real.

## Step 3c — Cross-page state consistency

Shared application data must stay consistent across pages **when the
reference demonstrates that behavior**. Number each check (CS01…):

- **Cart** — adding updates the header counter; the cart page shows the
  correct product; quantity changes update totals everywhere; removal
  updates every relevant counter; navigating away and returning preserves
  the expected state.
- **Favorites** — status consistent between product cards and detail
  pages; removal updates every location it appears in.
- **Search & filters** — selected filters stay consistent where
  appropriate; queries behave correctly between results and product pages;
  returning to a category restores the expected state when the reference
  does so.
- **Auth** — session state consistent across pages; protected pages follow
  the observed rules; login/logout update the relevant navigation elements.
- **General** — header/footer reflect shared state; badges and counters
  update correctly; modals/tabs/menus hold their state; refresh behavior
  matches the reference.

**Do not impose persistence where the original does not have it** — the
reference remains the source of truth.

## Deterministic & repeatable execution

Every important test defines: initial state · required test data ·
preconditions · exact action sequence · expected result · actual result ·
evidence · pass/fail status. Infrastructure rules:

- Consistent fixtures and a predictable initial state (seed data,
  controlled storage/cookies where appropriate).
- Independent test execution (no order dependency) in repeatable browser
  sessions.
- Reproducible test data; screenshot capture at relevant checkpoints;
  clear failure logs; reruns after fixes; regression pass after each batch.
- The same conditions must produce comparable results.
- **A test passes only when the expected behavior is verified — not
  because an element exists or a click event fires.**

## Responsive interaction testing

Beyond visual screenshots — test **actual mobile interactions** at
relevant viewports (desktop / tablet / mobile): touch navigation · mobile
menus and hamburger buttons · dropdowns · swipe where supported ·
horizontal carousels · sticky headers · mobile search · touch targets
(≥44px) · modals and bottom sheets · forms and mobile keyboards ·
orientation changes · scrolling behavior · responsive state transitions.

**Never assume a desktop interaction works correctly on mobile — test it.**
Native iOS/Android keep the `verified-deferred` policy: no native
interaction verification is claimed without an actual simulator or device
environment.

## Step 4b — Functional audit (completion evidence)

Before Phase 1 can be declared complete, produce the functional audit in
`.replica/reports/functional-audit.md`:

| metric | count |
|---|---|
| interactive elements discovered | {{n}} |
| implemented (genuinely functional) | {{n}} |
| implemented over disclosed simulation | {{n}} |
| successfully tested (passed) | {{n}} |
| partially implemented | {{n}} |
| inaccessible or unavailable (documented) | {{n}} |
| failed tests | {{n}} |
| remaining issues and limitations | {{n}} |

Every discovered interaction has an impl. + test status in the inventory —
no decorative or non-functional button may remain undocumented. **Never
declare 100% functional fidelity without evidence from actual testing**:
the audit numbers come from the inventory and the test runs, not from
self-assessment. Completion requires: every accessible page inspected,
every detected element implemented or documented as inaccessible, every
navigation link correct, search returning relevant results from authorized
data, filters/sorting genuinely changing results, forms validating, state
consistent, and all important journeys passing.

## Step 5 — Fix loop

S1/S2 first. Failing test written first, fix, watch it pass, keep the test.
Re-run the whole suite after each batch. Update `bugs.md` with the fixing
commit.

## Output

Test plan, specs, `bugs.md`, summary: cases run/passed/failed, bugs by
severity, fixed so far. Ship nothing with an open S1. Next: replica-diff
(final scoring), then stage 12 delivery.
