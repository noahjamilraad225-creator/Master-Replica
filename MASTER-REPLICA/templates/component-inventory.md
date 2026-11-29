# Component inventory — {{app}}

Every repeated UI part. IDs stable (C01…). Filled during recon (stage 4),
specified during design (stage 5), checked during diff (stage 10).

| ID | component | variants | states | tokens used | assets used | used on | build status | parity notes |
|----|-----------|----------|--------|-------------|-------------|---------|--------------|--------------|
| C01 | Button | primary, secondary, ghost, danger | default, hover, active, focus-visible, disabled, loading | accent, on-accent, radius-md | — | S01, S02, S07 | built | hover bg drift fixed iter 2 |

## Component spec block (design stage fills one per component)

```
Button
  variants   primary, secondary, ghost, danger
  sizes      sm 32px, md 40px, lg 48px
  states     default, hover, active, focus-visible (2px ring, accent),
             disabled, loading
  tokens     bg accent, text on-accent, radius md, font sm/600
  a11y       real <button>, visible focus, loading keeps the label for
             screen readers
  used on    S01, S02, S07
  evidence   section-styles.json → buttons[*] per screen
```

## Rules

- Every state the recon saw **plus** the ones it should have: focus,
  disabled, loading, error, empty.
- Tokens only — no raw hex/px inside components; missing values are added
  to `design-tokens.json` first.
- Interactive widgets are classified `functional` or `decorative` during
  recon; decorative ones are documented as limitations, never silently
  shipped as broken functional ones.
- Assets referenced by components must exist in `asset-inventory.md` with
  status `preserved` or `approved-substitute`.
