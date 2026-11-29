# Core: Platform Detection

Detect the target platform before choosing tools or conventions. Detecting
wrong means rebuilding an iOS screen with web idioms or vice versa — the
single most expensive early mistake.

## Detection signals

| Platform | Signals |
|---|---|
| Web | `package.json` (`next`, `react`, `vue`, `svelte`, `astro`), `index.html`, `.module.css`, tailwind config; reference is a URL |
| iOS | `.xcodeproj`/`.xcworkspace`, `*.swift`, `Info.plist`, `*.xcassets`, `.storyboard`/`.xib` (SwiftUI or UIKit) |
| Android | `build.gradle(.kts)`, `AndroidManifest.xml`, `*.kt`, `res/` (Views or Jetpack Compose) |
| Desktop | `electron` dep in package.json (Electron), `src-tauri/` (Tauri), `.cs`+`.xaml` (WPF/WinUI), Qt project files |
| Cross-platform | `react-native`/`expo` (→ mobile workflow with RN idioms), `flutter` (Dart, own widget system) |

When the reference itself is the artifact (screenshots of an app), detect
from the reference: SF Symbols / large-title nav bars → iOS; Material
components / system back gesture → Android; window chrome / desktop menus →
desktop. State your detection and confidence to the user before building.

## Tooling reality check (run at kickoff, report honestly)

| Platform | Ideal verification path | If unavailable |
|---|---|---|
| Web | Browser tool / DevTools protocol: screenshots, DOM, computed styles | Static HTML + user-provided screenshots (say the fidelity ceiling is lower) |
| iOS | macOS + Xcode + Simulator, Accessibility Inspector | **No simulator = no runtime verification.** Static analysis from screenshots + human visual check only; never claim tested-on-device |
| Android | `adb` + emulator, Layout Inspector, `screencap` | Same honesty rule |
| Desktop | Electron: Chrome DevTools against the renderer; Tauri: webview devtools | Native desktop without tooling: static + human verification |

Never claim native support has been tested if no native simulator/emulator
was available. Verification-deferred is a valid, honest state — mark it in
`screen-inventory.md` and the delivery report.

## Convention isolation

- iOS: pt-based layout, SF Pro / system fonts, native press states
  (highlight/opacity), safe areas, Dynamic Type. No web hover states.
- Android: dp/sp, Material motion, ripple, system back handling.
- Desktop: keyboard-first interactions, resizable windows, menu bars,
  multi-DPI.
- Web: hover/focus states, responsive breakpoints, scroll behaviors.

A reconstruction ports the *look and structure*, re-expressed with the target
platform's own components and conventions — unless the reference itself runs
on that platform, in which case match the reference's actual idioms.

## Cross-platform references

If the user references, say, an iOS app and wants a web rebuild (or vice
versa), that is an *adaptation*, not a replica: say so explicitly, keep the
four laws (assets, evidence, approvals, security), and map conventions
deliberately (nav bar → sticky header) with the mapping recorded in
`plan/scope.md`.
