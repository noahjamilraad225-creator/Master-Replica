# Asset inventory — {{app}}

Every original visual asset gets a row. Status vocabulary: `preserved` |
`approval-pending` | `approved-substitute` | `replaced` (Phase 2 only:
brand mapping approved row-by-row, original backed up at the ledger path).
**Nothing ships unless every row is `preserved`, `approved-substitute`, or
`replaced` with an approved mapping.** Policy: `core/asset-preservation.md`.

| ID | type | original filename | format | dimensions | aspect ratio | resolution | original location (URL / bundle path) | local path | associated screen(s) | rendering behavior | retrieval status | matching status | confidence | replace eligible | rights note |
|----|------|-------------------|--------|------------|--------------|------------|----------------------------------------|------------|----------------------|--------------------|------------------|-----------------|------------|------------------|-------------|
| A01 | logo | logo.svg | svg | 240×64 | 15:4 | vector | https://…/logo.svg | assets/logos/logo.svg | S01, S07 | inline, currentColor | preserved (downloaded, curl) | EXACT_MATCH | high | no (identity) | user-owned |
| A02 | video | hero.mp4 | mp4 | — | 16:9 | 1080p | https://…/hero.mp4 | — (403) | S01 | autoplay loop muted | approval-pending (AP-003) | MISSING | high | with care | user-owned |

**Two independent axes per row**:

- `retrieval status` = the preservation workflow (was the original
  obtained? is a gate open?) — governed by `core/asset-preservation.md`.
- `matching status` = the fidelity of what actually renders in the
  reconstruction: `EXACT_MATCH` (the original file, verified — by hash,
  dimensions, or pixel comparison; **never claimed without evidence**) ·
  `AUTHORIZED_EQUIVALENT` (authorized source the user approved, e.g. their
  own asset directory) · `REPLACEMENT` (original unobtainable — document
  the reason; never settle for a visually similar image when the original
  is accessible and authorized) · `MISSING` (nothing rendered — gate) ·
  `UNVERIFIED` (not yet checked). `confidence`: high / medium / low.

`replace eligible`: `no` (functional/identity imagery) · `with care`
(semantic — subject must match) · `yes` (safe). Filled during Phase 2
requirements analysis (`engines/brand-integration`); a replacement also
records the approved mapping ID and the backup path in
`.replica/plan/brand-assets.md`.

## Rendering behavior column

Record how the asset is *rendered*, exactly as observed: `object-fit`
(cover/contain/fill), applied filters, border-radius on containers, masks,
overlays, `background-position`, `object-position`, loading behavior
(eager/lazy), hover/scroll effects on the asset. These are part of the
asset — changing any of them without measured evidence violates Law 1.

## Retrieval ladder (record which was used)

1. downloaded from live source (curl / browser network capture /
   replicate-ui snapshot download)
2. extracted from rendered DOM (inline SVG `outerHTML` verbatim;
   `currentColor` SVGs are inlined, not `<img>`)
3. extracted from the user's build (xcassets, res/, bundle, Figma export)
4. user-provided file (highest authority)
5. approval gate → `approvals/pending/AP-###.md`

## Notes

- Download to the project's `assets/` output folder; reference local paths
  in code; keep the original location here for provenance.
- Keep `favicon`, `og:image`, `theme-color` from the reference `<head>`.
- If several DOM icons point at the same SVG URL, flag it (source-side
  artifact) — do not silently deduplicate; gate if it changes the UI.
- Fonts are assets too: exact family + weights + builds; or
  `approval-pending` with the closest open candidate and comparison
  screenshots. The same family from another distribution is a different
  build — boxes match and glyphs differ.
- A failed download never becomes a generated substitute: it becomes an
  approval gate with the reference screenshot attached.
