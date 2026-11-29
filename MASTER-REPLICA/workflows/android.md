# Workflow: Android reconstruction

Reference is an Android app (Kotlin, Views or Jetpack Compose); target is a
native Android build. Same pipeline, native instruments.

## Stage 1 — Reference acquisition

- From the user's own build: `res/` (drawables, mipmaps, values/colors.xml,
  dimens.xml, strings.xml, themes), `AndroidManifest.xml` — authoritative
  for assets, tokens, and copy.
- From a running app: emulator/device captures (`adb exec-out screencap -p
  > S01.png`), light + dark themes, all density buckets you intend to ship
  (mdpi…xxxhdpi or vector-only).
- Reference-only: user screenshots + store listing. Tier C honesty.

## Stages 4–6 — Inventories

Per screen: navigation component (activity/fragment, nav graph, bottom nav,
drawer, bottom sheet), Material 3 vs 2 idioms, edge-to-edge insets, states
(empty/loading/filled/error, shimmer vs spinner), dark theme values. Assets
from `res/` preserved verbatim (vector drawables, webp, adaptive icons).
Record `strings.xml` entries — copy is an asset (`core/asset-preservation.md`).

## Stage 7–8 — Build

Jetpack Compose preferred for new builds; XML Views when the target already
is. Tokens become `colors.xml`/`dimens.xml`/themes or Compose `MaterialTheme`
overrides. Preserve Material idioms the reference uses (ripples, FAB
placement, snackbar vs toast as observed).

## Stage 9 — Native adaptation

- dp/sp units; sp for text with font-scale respect.
- System back handling, predictive back where the reference supports it.
- Dark theme built per reference support; both appearances verified.
- Density handling: vectors preferred; preserve the reference's raster
  densities when it uses them.

## Stage 10 — Verification

- Emulator captures at the same device profile/OS as reference captures;
  `scripts/imgdiff.py` for per-screen scores.
- Layout Inspector for view/compose hierarchy; `adb shell dumpsys` for
  window metrics.
- **No emulator/device available = no runtime verification** — same honesty
  rule as iOS: `verified-deferred` + human checklist.

## Stage 11 — Testing

Espresso/Compose testing for the core flow on emulator; manual pass for
permissions, notifications, billing, deep links.

## Android-specific gotchas

- Material You dynamic color: if the reference uses it, capture both the
  dynamic extraction and the static fallback theme.
- Adaptive launcher icons are layered assets — preserve layers, not the
  flattened result.
- Font scales (1.0/1.3/2.0) change layout: verify at least 1.0 and 1.3.
