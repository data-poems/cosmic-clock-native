# Cosmic Clock

A native iOS app that wraps the Cosmic Clock web visualization in a thin
`WKWebView` shell. The clock renders concentric rings tracking time
(minutes to months), lunar phase, seasons, zodiac, Mercury retrograde, and
major 2026 world events on an HTML canvas, plus five **live-data** rings —
weather, seismic, aurora, solar wind, and near-earth asteroids. Pure vanilla
JS Canvas 2D, no framework.

## Live data

The five live rings are served by the Cosmic Clock aggregator, not fetched
from the browser. `web/index.html` sets

```js
window.COSMIC_AGGREGATE_URL = 'https://dr.eamer.dev/cosmic-api/aggregate';
```

before `app.js` runs, so the WKWebView (which has no HTML5 geolocation and a
null origin) gets located weather and the rest from one server-side call. The
server geolocates the device by its IP, fetches every feed, and returns a
single payload plus a short natural-language summary. The endpoint sends
`Access-Control-Allow-Origin: *` so the file-origin web view can reach it.

The clock needs network for the live rings; the time, lunar, seasonal, zodiac
and 2026 event rings render with no connection. Responses are cached in
`localStorage` and refreshed every 15 minutes, so a launched app keeps showing
the last fetch when it goes offline.

## Layout

- `web/` — the bundled web app (mirrors the live `dr.eamer.dev/clocks/cosmic/`
  clock, flattened so Copy Bundle Resources keeps every file at the bundle root).
  - `index.html` — the page chrome and asset references (flat relative paths).
  - `data.js` — static 2026 datasets, the `rings` array, moon-phase math.
  - `themes.js` — the 29 visual themes.
  - `app.js` — render loop, live-data fetch, hit-testing, tooltips, time travel.
  - `bioluminescent-style.css` — DOM chrome styling, one block per theme.
  - Google Fonts and Font Awesome load from their CDNs, so the control glyphs
    and display faces need network on first launch (WKWebView caches them
    after); offline, the page falls back to system fonts and the icon buttons
    render blank. Bundling them locally is the next step toward true offline.
- `ios/` — the native shell.
  - `project.yml` — xcodegen project definition. The `.xcodeproj` is
    generated; never hand-edit it. Edit `project.yml` and rerun
    `xcodegen generate`.
  - `CosmicClock/` — Swift sources, `Info.plist`, `PrivacyInfo.xcprivacy`,
    asset catalog. The shell loads the bundled `index.html` via `loadFileURL`
    with read access to its directory.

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

## Maintenance notes

- The static rings are hard-coded for the **2026 epoch** (event dates,
  retrograde windows, the moon-phase reference date, and the 365-day divisor).
  They need a yearly refresh in `web/data.js` to stay current.
- The near-earth-asteroid ring uses NASA's NEO feed via `DEMO_KEY`, which is
  heavily rate-limited and frequently returns nothing; the ring soft-fails to
  an error/dim state when that happens. Setting `NASA_API_KEY` on the
  aggregator server (free key from api.nasa.gov, 1000 req/hr) makes it reliable.

## Credit

Luke Steuber (luke@lukesteuber.com).
