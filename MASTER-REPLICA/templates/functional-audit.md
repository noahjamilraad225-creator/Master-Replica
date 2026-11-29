# Functional audit — {{app}} (reconstruction) · {{YYYY-MM-DD}}

Engine: `engines/replica-functional-audit` · Runs in phase 13, gates phase 15.
Independent from the visual audit — an app must pass both, separately.

## 1 — Coverage matrix

Statuses: `PASS` (behavior verified — expected result actually occurred) ·
`FAIL` (tested, broken) · `BLOCKED` (unavailable dependency/permission) ·
`NOT_TESTED` · `NEEDS_REVIEW` (expected behavior indeterminable).

| ID | page | element name | type | expected behavior | actual behavior | status | evidence (screenshot/console/network) | error details | suggested correction |
|----|------|--------------|------|-------------------|-----------------|--------|----------------------------------------|---------------|----------------------|
| F01 | S02 | C03 buy button | button | cart badge +1, item persisted after reload | click fires, badge updates, **item lost on reload** | FAIL | shot-f01.png + console clean + POST /cart 200 but GET /cart 404 | cart write succeeds, read endpoint missing | implement GET /cart read path |

Rows come from every page: buttons (incl. do-nothing/fake-success/repeated-
click checks), links, menus, dropdowns, selects, tabs, search, filters,
sorting, checkboxes, radios, toggles, sliders, modals, tooltips,
accordions, pagination, uploads, drag-and-drop, keyboard, touch — opening
AND closing behaviors.

### Sub-audits (each with rows above)

- **Forms**: required/optional, validation, empty + invalid + valid
  submissions, error/success messages, loading, duplicate submissions,
  reset, persistence.
- **Database**: connection, schema, relationships, FKs, CRUD, search/filter/
  sort/pagination over real data, duplicates, missing records, consistency,
  permissions/RBAC. **Persistence check: create/update → reload or re-query
  → data must survive.** Local frontend state is NOT database persistence.
- **API/backend**: status codes, request/response payloads, auth,
  validation, error handling, timeouts, failures, DB connectivity —
  flag any frontend-only feature (hardcoded success without data).
- **Auth & roles**: registration, login, logout, recovery, sessions,
  protected pages, unauthorized access, per-role permissions, user data,
  account updates.
- **Navigation**: every link/route/back/redirect/deep-link/refresh, unknown,
  empty and broken routes, **orphaned pages**.
- **Search & discovery**: exact/partial/no-result/empty/special chars/case,
  combined filters, pagination, result navigation — results must come from
  the actual dataset.

### Coverage (honest)

| metric | count |
|---|---|
| elements discovered | {{n}} |
| tested | {{n}} |
| PASS | {{n}} |
| FAIL | {{n}} |
| BLOCKED | {{n}} |
| NOT_TESTED | {{n}} |
| NEEDS_REVIEW | {{n}} |
| **coverage % (tested ÷ discovered)** | {{n}}% |

Never report 100% if any element is blocked or untested.

## 2 — Repair ledger

| bug ID | severity (S1–S4) | root cause group | files | minimal fix | test re-run | regression |
|--------|------------------|------------------|-------|-------------|-------------|------------|
| B01 | S2 | cart read path missing | api/cart.ts | add GET handler | PASS (re-run) | all green |

Group by root cause; minimal changes; preserve design and working
functionality. **Never mark a bug fixed without re-running its test.**
Destructive database or production tests require explicit user approval.

## 2b — Interaction coverage report (INTERACTION & NAVIGATION GATES)

Rediscovered after every repair pass — compare against the reference
inventory and flag the delta:

| metric | count |
|--------|-------|
| interactive elements discovered (reference) | {{n}} |
| elements discovered in the reconstruction | {{n}} |
| elements tested | {{n}} |
| working (PASS) | {{n}} |
| broken (FAIL) | {{n}} |
| incorrect destinations (right page class, wrong content) | {{n}} |
| missing handlers (visually present, does nothing) | {{n}} |
| blocked | {{n}} |
| untested | {{n}} |
| **missing interactions (in reference, absent in reconstruction)** | {{n}} |

Each broken/incorrect/missing row carries evidence and a recommendation,
and feeds the repair ledger (§ 2). The NAVIGATION GATE additionally
requires: expected routes and destinations verified, back/forward working,
deep links landing in the observed state, no orphaned or broken routes.

## 3 — Final report

1. Application overview: {{…}}
2. Pages discovered: {{n}} (list)
3. Interactive elements discovered: {{n}}
4. Buttons tested: {{n}}
5. Forms tested: {{n}}
6. Database operations tested: {{n}}
7. API endpoints tested: {{n}}
8. User roles tested: {{n}}
9. User journeys tested: {{n}}
10. Failed tests: {{n}}
11. Blocked tests: {{n}}
12. Bugs discovered: {{n}} (by severity)
13. Bugs fixed: {{n}} (with re-run evidence)
14. Regression test results: {{…}}
15. Remaining risks: {{…}}
16. Final coverage statistics: {{…}}

## 4 — Five independent verdicts

| verdict | result | evidence |
|---------|--------|----------|
| VISUAL VALIDATION | pass / partial / fail / not-tested | link to visual audit (clone-ui/diff) |
| FUNCTIONAL VALIDATION | pass / partial / fail / not-tested | coverage matrix above |
| DATABASE VALIDATION | pass / partial / fail / not-tested | CRUD + persistence checks |
| BACKEND VALIDATION | pass / partial / fail / not-tested | API audit |
| END-TO-END VALIDATION | pass / partial / fail / not-tested | journeys A/B/C |

Each verdict carries evidence. An absent layer (no database in scope) is
`not-tested` with the reason — never silently omitted. The delivery gate
fails while FUNCTIONAL VALIDATION is not `pass`, regardless of build
success or a loading Preview.
