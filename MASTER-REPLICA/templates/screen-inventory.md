# Screen inventory — {{app}} ({{platform}})

Scope: {{slice being reconstructed}} · Date: {{YYYY-MM-DD}} · Mode: {{1 complete | 2 visual | 3 functional | 4 full (default)}}

One row per screen (pages, modals, sheets, tab states that change layout).
IDs are stable (S01…) — every other artifact references them. Never delete
rows; superseded screens are marked so.

| ID | name | reference screenshot | dimensions (px) | components | navigation entry point | interactive states | outgoing navigation paths | asset refs | inspection status |
|----|------|---------------------|-----------------|------------|------------------------|--------------------|---------------------------|------------|-------------------|
| S01 | | source/S01/1440.png | 1440×900 | C01, C02 | header nav → "Pricing" | loading, empty, filled, error, success | → S02, → S03 (modal) | A01, A04 | pending |

## Rules

- **States must be enumerated**: empty, loading (skeletons or spinners —
  note which the reference uses), filled, error, **success**, permission
  denied, long content, offline, responsive variants (mobile layout counts
  as a state). Also inventory scrollable regions (independent scroll areas,
  sticky/fixed chrome within them) and their behavior.
- **A state you did not record is a state you will not build.**
- **Never mark an inaccessible screen as inspected.** Auth-gated surfaces
  without authorization are `unreachable` — the row documents why and what
  would be needed; they are never invented.
- Reference screenshots live in `.replica/source/S{{xx}}/` at captured
  viewports; the row links them.

inspection status: `pending` → `captured` → `built` → `verified` (evidence
linked) → `verified-deferred` (tooling unavailable, human check required) →
`unreachable` (never inspected, never invented).

## Navigation map

```
S01 (entry: direct URL)
 ├→ S02 (nav item "X")     ├→ S05 (card click)
 ├→ S03 (nav item "Y")
 └→ S04 (footer link)
S02 → S02-m1 (submenu) → S06
```

Menus and submenus are entries too — a dropdown section that exists in the
reference gets its own row when its content differs from the parent page.

## Flows

```
F01 {{goal}}
    S01 -> S02 -> S03
    happy-path clicks: {{n}}   (the number to beat)
    edge: {{no slots this week | time zone differs | slot taken mid-form | back button | refresh | expired session | …}}
```

## Inferred data model (only if app reconstruction)

```
{{Entity}}  {{fields}}
            evidence: {{S-IDs, help articles}}        confidence: high | medium | guess
```

Guesses are labeled guesses — the architect converts only high-confidence
rows into schema.

## Out of scope (cannot or should not be reconstructed)

- {{licensed content, other users' data, partner networks, hardware}}

## Size

Screens {{n}}, flows {{n}}, entities {{n}}. Hard parts: {{realtime, sync,
payments, offline…}}. Size: S (days) | M (weeks) | L (quarter) | XL (rescope).
