# Workflow: iOS reconstruction

Reference is an iOS app (SwiftUI or UIKit); target is a native iOS build.
Same pipeline, native instruments.

## Stage 1 — Reference acquisition

- From the user's own build: Xcode project, `xcassets` catalogs,
  `Info.plist`, Storyboards/XIBs — the authoritative source for assets,
  colors (asset catalogs / named colors), and localized strings.
- From a running app: Simulator screenshots at every required device/size
  class (`xcrun simctl io booted screenshot`), light + dark mode, Dynamic
  Type at default and largest accessibility sizes.
- Reference-only (no build access): screenshots the user provides; app
  store listing images. Tier C honesty rules apply — say the ceiling is
  lower.

## Stages 4–6 — Inventories

Inventory per screen: navigation idiom (navigation stack, tab bar, modal
sheet, split view), safe areas, keyboard avoidance, states (empty, loading
with skeletons or spinners, filled, error, offline), dark mode variants,
accessibility labels the reference sets. Assets from `xcassets` are
preserved verbatim — image sets, @1x/@2x/@3x, tint, rendering mode. SF
Symbols used by the reference are recorded by name.

## Stage 7–8 — Build

SwiftUI preferred for new builds (declarative maps well to captured
structure); UIKit when the target already is UIKit. Tokens become named
colors + typography styles (`Font.custom`/system styles), spacing as
constants. Preserve the reference's idioms — a large-title nav bar stays a
large-title nav bar; do not flatten it into a custom header unless the
reference does.

## Stage 9 — Native adaptation

- pt-based layout, safe-area respecting, Dynamic Type support.
- Press states are native (highlight/opacity/scale) — no web hover
  equivalents invented.
- Dark mode: if the reference supports it, both appearances are built and
  verified; if not, single appearance as captured.
- Localized strings preserved from the reference's string catalogs when
  rebuilding the user's own app.

## Stage 10 — Verification

- Simulator captures at the same device + OS version as the reference
  captures; per-screen diffs with `scripts/imgdiff.py` (scales to common
  width; retina vs non-retina compares fine).
- Accessibility Inspector for labels/contrast; `xcrun simctl` for scripted
  capture loops.
- **No macOS/Xcode/Simulator available = no runtime verification.** Mark
  screens `verified-deferred`, do the static-analysis pass, hand the user a
  human-verification checklist. Never claim device testing that did not
  happen.

## Stage 11 — Testing

XCUITest (or `xcrun simctl` + manual checklist when unavailable). Core flow
end to end on Simulator; manual pass for Touch/Face ID, push notifications,
StoreKit flows.

## iOS-specific gotchas

- SF Pro system font metrics differ from web — compare at native scale, not
  web pixel math (`core/pixel-fidelity.md` platform note).
- Sheet detents, context menus, swipe actions are interaction surfaces —
  inventory them, they are part of the UX parity.
- `xcassets` named colors carry dark/high-contrast variants — preserve the
  variants, not just the default.
