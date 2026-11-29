---
name: replica-functional-audit
description: Engine — proves the reconstructed application actually WORKS, not just that it looks right. Systematic button audit (click every button, inspect handlers, check JavaScript errors, verify the action is connected to real logic), interaction/form audits, database CRUD and real-persistence audit, API/backend audit detecting frontend-only features, authentication and role audit, navigation audit with orphaned-page detection, search/data-discovery audit, coverage matrix (PASS/FAIL/BLOCKED/NOT_TESTED/NEEDS_REVIEW), root-cause repair loop, and the final audit report with independent visual/functional verdicts. Runs in phase 13 (strengthened) and gates phase 15 delivery.
---

# Engine: replica-functional-audit — does it actually work?

**The problem this engine exists for**: some buttons work, others do
nothing; some interactions look correct in Preview but are not connected to
real functionality; features can be visually implemented without being
operational. **A successful build is not proof of a working application,
and Preview loading proves nothing.** This engine audits, tests, documents
and feeds repairs — then re-verifies.

**Two independent validations** (an app must pass both, separately):

| gate | covers | owned by |
|---|---|---|
| VISUAL AUDIT | screenshots, layout, typography, colors, spacing, responsive, animations | `engines/clone-ui` Phase 5 + `engines/replica-diff` |
| FUNCTIONAL AUDIT | buttons, navigation, forms, database, APIs, auth, journeys, application logic | **this engine** |

A visually accurate application does not automatically receive a functional
pass — and never the reverse. Reuses the existing Playwright infrastructure
(`engines/replicate-ui` workspace); no new dependencies.

## A — Button audit (the deepest check)

For **every** button on every accessible page: (1) identify its label;
(2) locate it (screen + component); (3) determine its intended action;
(4) inspect its event handler in the reconstructed code; (5) click it via
browser automation; (6) observe what happens; (7) **verify the expected
result actually occurs** (state change, navigation, data change — not just
"no crash"); (8) check for JavaScript errors; (9) **verify the action is
connected to real application logic** — not a decorative handler;
(10) record with evidence (screenshot + console + network).

Detect: buttons that do nothing · missing handlers · incorrect handlers ·
broken navigation · wrong action triggered · fake success messages ·
permanently disabled buttons · buttons that work only sometimes · buttons
that fail after repeated clicks · buttons that trigger unexpected errors.
**A button is never marked functional merely because it can be clicked.**

## B — Complete interaction audit

Every interactive element type: buttons · links · navigation menus ·
dropdowns · select menus · tabs · search bars · filters · sorting ·
checkboxes · radios · toggles · sliders · modals · dialogs · tooltips ·
accordions · pagination · file/image uploads · drag-and-drop · keyboard ·
touch. Test **opening and closing** behaviors separately, and every
important state (hover, focus, active, disabled, loading, error).

## C — Form audit

Required/optional fields · email/password validation · invalid inputs ·
empty submissions · valid submissions · error messages · success messages ·
loading states · duplicate submissions · form reset · data persistence.
**Verify forms actually submit and process data** — a form that renders
and validates but stores nothing is `FAIL` or `implemented-over-sim`, per
the disclosure policy.

## D — Database audit (real persistence, not frontend state)

Inspect the reconstructed app's database architecture, then test actual
data operations: connection · tables/schemas · relationships · foreign
keys · CRUD (create, read, update, delete) · search queries · filters ·
sorting · pagination · persistence across reloads · duplicate records ·
missing records · data consistency · permissions and role-based access.

**The critical check**: when a user creates or updates information, verify
the change is **actually persisted in the database** — do not confuse local
frontend state with successful database persistence. Re-query or reload and
confirm the data survives.

Safety rules: safe test data only; development or staging environments;
**never delete real user data; never run destructive tests against
production without the user's explicit approval** (an approval gate —
`core/human-approval.md`). Where the reconstruction deliberately ships a
disclosed simulation instead of a database, audit the simulation against
its disclosure — persistence claims without a real store are `FAIL`.

## E — API and backend audit

For every endpoint the reconstruction exposes or consumes: HTTP status
codes · request payloads · response payloads · authentication ·
authorization · validation · error handling · timeouts · network failures ·
loading behavior · database connectivity · API/frontend integration.
**Detect features that only work in the frontend with no real backend
implementation** — these are exactly the Preview-passes-but-broken class.
An endpoint returning hardcoded success without touching data is
`implemented-over-sim` at best, `FAIL` if undisclosed.

## F — Authentication and user roles

Registration · login · logout · password recovery · session persistence ·
protected pages · unauthorized access · role permissions · user-specific
data · account updates. Test **every available role** — never assume all
roles share permissions.

## G — Navigation audit

Build the complete navigation map, visit every accessible page, verify:
every link · every menu item · every internal route · back buttons ·
redirects · deep links · page-refresh behavior · unknown routes · empty
routes · broken routes. **Detect inaccessible or orphaned pages** —
reachable in code but linked from nowhere, or linked but 404.

## H — Search and data-discovery audit

Exact matches · partial matches · no-result queries · empty queries ·
special characters · case sensitivity · combined filters · search
pagination · result navigation. **Verify results correspond to actual
available data** — results must come from the dataset, not arbitrary
invention.

## Automated execution (Playwright)

Per page: open → discover interactive elements (accessibility selectors —
roles, labels, test IDs; never fragile CSS-only) → build the interaction
inventory rows → determine expected behavior (application logic +
recon evidence + user docs; ambiguous → `NEEDS_REVIEW`, asked if blocking)
→ execute → capture screenshots at checkpoints → **record network requests
and console errors** (they are evidence, and the fastest "button did
nothing" detector) → inspect failed interactions → save evidence. When an
interaction requires a real external service, identify availability and
safety first — **never fake successful results**.

## Coverage matrix (`templates/functional-audit.md`)

Every interactive element gets a recorded status:

| status | meaning |
|---|---|
| `PASS` | behavior verified successfully (expected result occurred) |
| `FAIL` | behavior tested and found broken |
| `BLOCKED` | testing prevented by an unavailable dependency or permission |
| `NOT_TESTED` | not yet tested |
| `NEEDS_REVIEW` | expected behavior cannot be determined reliably |

Per element record: page · element name · type · expected behavior · actual
behavior · test status · evidence · error details · **suggested
correction**. Coverage is calculated over elements **actually discovered
and tested** — never report 100% coverage if any element is blocked or
untested.

## Repair loop (Part 5)

1. Group bugs by root cause (one bad wrapper can break ten buttons).
2. Identify the relevant source files.
3. Propose minimal changes — preserve the existing design, the working
   functionality, and the asset-preservation laws; no refactoring
   opportunism.
4. Fix confirmed bugs where safe; unsafe or ambiguous fixes → approval
   gate.
5. **Run the failed test again.**
6. Run regression tests on previously working features.
7. **Never mark a bug fixed without running its test again** — the ledger
   records fix commit + re-run result.

## Final audit report (`templates/functional-audit.md` § report)

Application overview · pages discovered · interactive elements discovered ·
buttons tested · forms tested · database operations tested · API endpoints
tested · user roles tested · journeys tested · failed tests · blocked
tests · bugs discovered · bugs fixed · regression results · remaining
risks · final coverage statistics — with screenshots/evidence attached to
every failure, and **five independent verdicts**:

**VISUAL VALIDATION** · **FUNCTIONAL VALIDATION** · **DATABASE VALIDATION** ·
**BACKEND VALIDATION** · **END-TO-END VALIDATION** — each `pass` /
`partial` / `fail` / `not-tested` with evidence. Never claim an entire
application works while important tests remain unverified; an absent
database or backend verdict is `not-tested` and it says why.

## Pipeline integration

- Phase 13 (functional testing) runs this engine **after**
  `engines/replica-test`'s A/B/C journeys and before phase 14.
- Findings feed `bugs.md` (S1–S4 severity) → repair loop → re-test →
  regression → audit re-run until the functional verdicts stabilize.
- Phase 15 delivery gate requires: visual gate AND functional gate passed
  independently, all five verdicts stated, functional audit coverage
  honest. **A green build or a loading Preview never satisfies this gate.**
