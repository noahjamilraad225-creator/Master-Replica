# Core: Asset Preservation (Law 1 — overrides all engines)

This policy overrides every conflicting instruction in any engine, including
imported ones. If an engine suggests generating or substituting assets, this
file wins. The only exception path is a human approval gate
(`core/human-approval.md`).

## The single governed exception: Phase 2 brand integration

The never-list above applies to **Phase 1** — the faithful reconstruction —
and to every engine, always. The only path to replacing an original visual
asset is the Phase 2 workflow (`engines/brand-integration`), which requires:

1. Phase 1 delivered and the user's **explicit approval of the transition**
   (the gate is never automatic).
2. A requirements analysis distinguishing placements from unique files.
3. User-provided images — never generated ones — classified and mapped.
4. **Row-by-row mapping approval** by the user before anything changes.
5. Replacement of the image file only: container dimensions, positioning,
   layout, aspect ratios, responsive behavior, radii, shadows, filters,
   object-fit, and component structure preserved verbatim.
6. Originals backed up under `.replica/backup/assets/` and identifiable —
   every replacement reversible.
7. A full functional regression after replacement.

Outside that governed workflow, the never-list is absolute.

## Scope

Every original visual asset: photos, logos, illustrations, icons, videos,
backgrounds, fonts, SVGs, Lottie/animated assets, favicons, og-images, audio,
3D models, canvas/WebGL-drawn assets.

## Absolute rules — NEVER

- Never generate new AI images (or hand-drawn substitutes) for an original asset.
- Never replace original photos, logos, illustrations, or icons.
- Never invent icons or visual assets.
- Never delete original visual resources.
- Never arbitrarily crop an image; never change its dimensions, aspect ratio,
  positioning, or applied filters/effects without measured evidence that the
  reference does it that way.
- Never change an asset's rendering behavior (object-fit, border-radius on
  image containers, masks, overlays) without that same evidence.
- Never replace original fonts without explicit user authorization.
- If an original asset cannot be retrieved or identified → human approval
  gate (`core/human-approval.md`): do not invent a replacement, do not
  silently remove the element, document the problem, show the affected
  reference, ask the user, wait for instructions before changing that
  element. Never improvise.

## Retrieval ladder (try in order, record the method)

1. **Download from the live source** — `curl -L` with a referer header, or
   the browser tool's network capture. Handles most CDN assets. For
   `_next/image`-style proxies, prefer the underlying static path the HTML
   also references.
2. **Extract from the rendered DOM** — inline SVGs must be saved verbatim via
   `outerHTML` (kerning and custom shapes cannot be rebuilt from text). SVGs
   with `fill="currentColor"` are inlined in the output HTML, not referenced
   via `<img>` — `<img>` breaks currentColor inheritance and the logo turns
   invisible on dark backgrounds.
3. **Extract from the user's build** — for reconstructions of the user's own
   app: asset catalogs (`xcassets`, `res/`), bundle files, Figma exports the
   user provides.
4. **User-provided files** — ask the user for the original file; it is the
   highest-authority source.
5. **Approval gate** — unretrievable: record, pause, ask (see below).

Downloaded assets go to the project's `assets/` output folder (part of the
deliverable), referenced by local path; the source URL is recorded in
`asset-inventory.md`. Keep `favicon`, `og:image`, and `theme-color` from the
source `<head>` — substituting a favicon is visible drift.

## Fonts

- Open-licensed or user-owned fonts: preserve the exact family, weights, and
  loading mechanism (self-host or the same Google Fonts import).
- Proprietary fonts the user does not hold a license for: **do not silently
  substitute.** Record the observed font, find the closest open candidate
  (with evidence: category, x-height, weight range), and open an approval
  gate with the comparison screenshots.

## Asset inventory discipline

Every asset gets a row in `templates/asset-inventory.md` (copied to
`.replica/plan/`): asset identifier, original filename, file format,
dimensions, aspect ratio, original location (URL or bundle path), associated
screen(s), rendering behavior (object-fit, filters, radii, masks as
observed), and source + retrieval status. Assets stay independent from
reusable components in the output (an `assets/` folder, referenced by path).
Run an icon-uniqueness check: if several DOM icons point at the same SVG
URL, that is a source-side artifact — flag it in the inventory and gate to
the user rather than silently deduplicating.

## Status vocabulary

- `preserved` — original retrieved and used verbatim.
- `approval-pending` — gate open; the affected screen/task is paused.
- `approved-substitute` — the user explicitly chose a substitute; record
  their instruction verbatim in `approvals/resolved/AP-###.md`.

## Rights check (kickoff)

Before stage 1, confirm with the user that they have the right to reproduce
the reference interface and reuse its assets (their own product, an
authorized redesign, a license). If rights are unclear, state the concern
and let the user decide; record the answer in `plan/scope.md`.
