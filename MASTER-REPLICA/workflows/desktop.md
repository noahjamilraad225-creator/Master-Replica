# Workflow: Desktop reconstruction

Reference is a desktop application — Electron, Tauri, or native (WPF/WinUI,
Qt, AppKit). Same pipeline; the instrument differs by runtime.

## Stage 1 — Reference acquisition

- **Electron**: the renderer is a web runtime — Chrome DevTools attach
  directly (computed styles, DOM, screenshots). `inspect_electron`-style
  tooling or `--remote-debugging-port` on the user's own build.
- **Tauri**: webview devtools (WebView2/WKWebView/WebKitGTK builds) for
  renderer inspection; Rust shell out of scope (`core/security.md`).
- **Native (WPF/WinUI, Qt, AppKit)**: screenshots at each window size +
  DPI the user provides or capture from their build; no DOM — measurements
  come from screenshots and the user's own project sources (XAML, .ui
  files, XIBs).

## Stages 4–6 — Inventories

Per window/screen: window chrome (custom title bar? traffic lights?),
menus/toolbars, panes and splitters, keyboard shortcuts (they are UX
parity), states (empty/loading/filled/error), multi-DPI variants, theming
(light/dark/system). Assets from the user's build preserved verbatim
(icon sets at all sizes, .ico/.icns layered formats).

## Stage 7–8 — Build

- Electron/Tauri: web tech with the same rules as `workflows/web.md` inside
  the shell; native shell features (menus, tray, auto-update) mapped from
  the reference's observable behavior.
- Native: the target's own framework (WPF→XAML, Qt→QML, AppKit→SwiftUI/
  AppKit), tokens as framework resources.

## Stage 9 — Desktop adaptation

- Resizable windows: min sizes, breakpoints for pane collapse, drag/resize
  behaviors as observed.
- Keyboard-first: tab order, accelerators, focus rings visible and matching
  platform conventions.
- Multi-DPI: verify at 100%/125%/150% scaling on Windows; @1x/@2x on macOS.
- System theming: light/dark/system-follow per reference support.

## Stage 10 — Verification

- Electron/Tauri: full web verification stack (style-diff, imgdiff, passes
  A–E) against the renderer.
- Native: screenshots at matched window sizes/DPI + `scripts/imgdiff.py`;
  hierarchy checks via the framework's inspector where available.
- Tooling absent → `verified-deferred` + human checklist (honesty rule).

## Stage 11 — Testing

Playwright/Spectron-style for Electron renderers; framework UI tests
(WinUI/Espresso equivalents) or manual checklists for native. Installers,
deep links, tray/menu behaviors are manual-pass territory.

## Desktop-specific gotchas

- Custom chrome (frameless windows, custom title bars) has drag regions and
  double-click maximize — inventory them; a title bar that looks right but
  won't drag is an S3 bug.
- Scrollbar styling differs per platform — preserve the reference's.
- Menus and accelerators are part of the interface: reconstruct them from
  observation, with the shortcuts the reference exposes.
