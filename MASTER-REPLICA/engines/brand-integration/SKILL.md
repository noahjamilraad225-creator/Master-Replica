---
name: brand-integration
description: Engine — Phase 2 only. Replaces selected original visual assets with user-provided brand images after Phase 1 (the faithful reconstruction) has been completed and explicitly approved. Requirements analysis, batch collection, intelligent image classification, row-by-row mapping approval, controlled replacement that preserves all rendering behavior, and full regression. The interface structure, navigation, components and behavior never change in this phase.
---

# Engine: brand-integration — controlled brand asset integration (Phase 2)

**Entry condition (hard gate):** this engine runs only after Phase 1
(complete replication, interaction tests, visual comparison, final audit)
has been delivered **and the user has explicitly approved the transition**.
Phase 2 never starts on its own, on a timer, or as a side effect of
finishing Phase 1. The approval is recorded in
`.replica/approvals/resolved/PHASE2-GATE.md`.

**Invariants for the whole phase:** structure, navigation, components, and
behavior stay untouched. Only approved image files change — container
dimensions, positioning, layout, aspect ratio handling, responsive
behavior, border radii, shadows, filters, object-fit, and component
structure are preserved verbatim. Originals are backed up and identifiable:
every replacement is reversible.

Working artifacts: `templates/brand-asset-analysis.md` filled into
`.replica/plan/brand-assets.md`; originals backed up under
`.replica/backup/assets/` before the first replacement.

## Step 1 — Requirements analysis (Module 4)

Analyze the reconstructed application and identify every replaceable image
placement. Classify each into: hero images, main banners, product images,
category images, collection images, profile images, promotional images,
background images, editorial images, decorative images. For every placement
record: asset ID, screen ID, original asset, dimensions, aspect ratio,
display behavior (object-fit, filters, radii as observed), importance
(critical / high / medium / low), replacement eligibility (`yes` /
`with care` / `no` for functional imagery), and recommended image
requirements (minimum dimensions, ratio range, format).

Compute the requirements summary and present it — **placements are not
unique files**: an image reused in five locations needs one replacement
file. Report: total placements, total unique original assets, unique images
required, how many are reusable across screens, recommended number of brand
images, optional additional images.

## Step 2 — Collection (Module 5)

Ask the user for their brand images, stating: how many unique images are
recommended, which categories need images (hero / products / categories /
…), required aspect ratios, recommended dimensions, supported formats,
which images are essential, which are optional. Accept multiple images in
one batch and further batches later. **Never generate missing brand
images. Never silently reuse unrelated images** — a missing slot stays an
open question, not an improvisation.

## Step 3 — Classification (Module 6)

For every provided image, extract from the file: dimensions, aspect ratio,
resolution, format, visual subject, main colors, quality, composition,
product/category relevance, duplicate status. Score suitability for each
candidate placement: **strong match / possible match / poor match /
unsuitable**. Do not invent image contents — read the image and describe
what is actually in it. Uncertain classification → ask the user. Report
poor/unsuitable images with reasons; they are never quietly reused for an
unrelated slot.

## Step 4 — Mapping (Module 7)

Propose a visual mapping original → user image, showing for every row:
original image, user image, destination screen, destination component,
proposed replacement, compatibility (ratio, subject, colors), confidence.
The user approves, rejects, or changes **individual** mappings. Nothing is
replaced before row-level approval. Rejected rows stay on their original
asset.

## Step 5 — Controlled replacement (Module 8)

Replace only approved assets, only the image file. Preserve: container
dimensions, positioning, layout, aspect ratios, responsive behavior, border
radii, shadows, image filters, object-fit behavior, component structure. Do
not touch unrelated design elements, do not redesign, do not change
navigation or functionality. Back up the original first (ledger row in the
analysis file), then swap, then screenshot the placement.

## Step 6 — Final regression (Module 9)

Re-run the full interaction inventory and journeys: every screen revisited,
every replaced image checked (quality, responsive cropping, layout
integrity), navigation, search, filters, forms, product interactions, cart
and favorites retested where applicable. Confirm brand integration broke
nothing — the regression report goes to `.replica/reports/` and gates
delivery. Any regression on an approved mapping → revert that mapping from
backup and re-propose.

## Output (Module 10 deliverables, with Phase 1 artifacts)

Personalized application; brand image requirements; user-approved asset
mapping; replacement ledger; final regression report — alongside Phase 1's
deliverables (reconstruction, interaction system, navigation graph,
inventories, comparison and test reports, known limitations).
