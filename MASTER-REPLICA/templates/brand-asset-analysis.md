# Brand asset analysis — {{app}} (Phase 2 — after Phase 1 approval)

Three tables: placements (what could be replaced), classification (what the
user provided), mapping (what will change, approved row by row). The
interface structure, navigation, components and behavior never change in
this phase.

## 1 — Image placements & requirements (Module 4)

| placement ID | screen | original asset | category | dimensions | aspect ratio | display behavior | importance | replacement eligible | recommended requirements |
|--------------|--------|----------------|----------|------------|--------------|------------------|------------|----------------------|--------------------------|
| P01 | S01 | A02 | hero image | 1920×900 | 32:15 | cover, fixed | critical | yes | ≥1920px wide, 2:1–16:9, jpg/webp |

Categories: hero images · main banners · product images · category images ·
collection images · profile images · promotional images · background images ·
editorial images · decorative images.

Importance: critical (brand-defining placement) / high / medium / low.
Eligibility: `yes` (safe to replace without losing meaning) / `with care`
(semantic meaning — match the subject) / `no` (functional imagery: icons,
UI screenshots, diagrams).

### Requirements summary (the counts the user needs)

| metric | value |
|--------|-------|
| total image placements | {{n}} |
| total unique original assets | {{n}} |
| **unique images required** (placements sharing one file count once) | {{n}} |
| reusable across screens (one file, many placements) | {{n}} |
| **recommended brand images** | {{n}} |
| optional additional images | {{n}} |

Never confuse placements with unique files: an image reused in five
locations needs one replacement file.

## 2 — User image classification (Module 6)

| image ID | file | dimensions | ratio | resolution | format | visual subject | main colors | quality | composition | relevance | duplicate of | suitability |
|----------|------|------------|-------|------------|--------|----------------|-------------|---------|-------------|-----------|--------------|-------------|
| U01 | hero-brand.jpg | 2400×1200 | 2:1 | high | jpg | storefront exterior | green, cream | sharp | subject centered | hero, banners | — | strong match |

Suitability: `strong match` / `possible match` / `poor match` /
`unsuitable`. Extract dimensions, subject, colors, quality **from the
actual files** — never invent image contents. Uncertain classification →
ask the user. Poor/unsuitable images are reported with reasons, not
silently reused elsewhere ("never silently reuse unrelated images").

## 3 — Mapping proposal (Module 7 — approve row by row)

| mapping ID | original asset (thumb) | user image (thumb) | destination screen | destination component | compatibility | confidence | decision |
|------------|------------------------|--------------------|--------------------|-----------------------|---------------|------------|----------|
| M01 | A02 hero.jpg | U01 hero-brand.jpg | S01 hero | C02 hero banner | exact ratio match, subject swap | high | **approved / rejected / changed → M01-b** |

Present each mapping with both thumbnails side by side. The user approves,
rejects, or changes **individual** mappings. **No replacement happens
before row-level approval.**

## 4 — Replacement ledger (Module 8 — filled during replacement)

| mapping ID | replaced on | backup path (original) | container dims kept | aspect ratio kept | object-fit kept | radii/shadow/filter kept | regression pass |
|------------|-------------|------------------------|---------------------|-------------------|-----------------|--------------------------|-----------------|
| M01 | {{date}} | .replica/backup/assets/A02.hero.jpg | ✓ | ✓ | ✓ | ✓ | J-all retested ✓ |

Originals are backed up and identifiable — every replacement is reversible.
Only the image file changes: container dimensions, positioning, layout,
aspect ratio handling, responsive behavior, border radii, shadows, filters,
object-fit, and component structure are preserved verbatim.
