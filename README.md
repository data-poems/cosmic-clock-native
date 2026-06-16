# Cosmic Clock

An offline iOS app that wraps the Cosmic Clock web visualization in a thin
`WKWebView` shell. The clock renders concentric rings tracking time
(milliseconds to months), lunar phases, zodiac constellations, and major
2026 world events on an HTML canvas — pure vanilla JS Canvas2D, no
dependencies.

## Layout

- `web/` — the bundled web app (source of truth).
  - `index.html` — self-contained page. Google Fonts and the GoatCounter
    analytics script have been stripped so it runs fully offline; it falls
    back to system fonts.
  - `bioluminescent-style.css` — theme stylesheet (24 themes).
- `ios/` — the native shell.
  - `project.yml` — xcodegen project definition. The `.xcodeproj` is
    generated; never hand-edit it. Edit `project.yml` and rerun
    `xcodegen generate`.
  - `CosmicClock/` — Swift sources, `Info.plist`, `PrivacyInfo.xcprivacy`,
    asset catalog. The shell loads the bundled `index.html` via
    `loadFileURL` with read access to its directory; there is no
    `WKAppBoundDomains` entry because all assets are local.

## Build

```bash
cd ios
xcodegen generate
xcodebuild -project CosmicClock.xcodeproj -scheme CosmicClock \
  -sdk iphonesimulator -configuration Debug build
```

- Bundle id: `com.lukesteuber.cosmicclock`
- Display name: Cosmic Clock
- Deployment target: iOS 16.0
- The app icon is a solid near-black (`#050505`) placeholder; replace it
  before release.

## Maintenance note

The web app's outer ring plots **2026 world events** (holidays, sports,
astronomical events, seasons, news, space launches). Those dates are
hard-coded for the 2026 epoch and will not advance on their own — the
ring needs a yearly refresh in `web/index.html` to stay current.

## Credit

Luke Steuber (luke@lukesteuber.com).
