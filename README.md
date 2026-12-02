# Cosmic Clock: 2026 Edition

A native iOS app that wraps the Cosmic Clock web visualization in a thin
`WKWebView` shell. The clock renders concentric rings tracking time
(minutes to months), lunar phase, seasons, zodiac, Mercury retrograde, and
major 2026 world events on an HTML canvas, plus five **live-data** rings:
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
`localStorage` and refreshed every 15 minutes. If a refresh fails, the last
cached response is restored even after an offline relaunch and even when it is
older than 15 minutes. Those readings and the summary may be out of date;
without a cached response, the live rings show an error state.

## Layout

- `web/`: the bundled web app (mirrors the live `dr.eamer.dev/clocks/cosmic/`
  clock, flattened so Copy Bundle Resources keeps every file at the bundle root).
  - `index.html`: the page chrome and asset references (flat relative paths).
  - `data.js`: static 2026 datasets, the `rings` array, moon-phase math.
  - `themes.js`: the 29 visual themes.
  - `app.js`: render loop, live-data fetch, hit-testing, tooltips, time travel.
  - `bioluminescent-style.css`: DOM chrome styling, one block per theme.
  - Controls use inline SVGs and work offline. Display faces load from the
    third-party Google Fonts service; offline, the page uses system fonts.
  Coordinate changes to the bundled web app with the live clock's source.
- `ios/`: the native shell.
  - `project.yml`: XcodeGen project definition. The `.xcodeproj` is
    generated; never hand-edit it. Edit `project.yml` and rerun
    `xcodegen generate`.
  - `CosmicClock/`: Swift sources, `Info.plist`, `PrivacyInfo.xcprivacy`,
    asset catalog. The shell loads the bundled `index.html` via `loadFileURL`
    with read access to its directory.

## Build

Requires macOS, Xcode with the iOS SDK and Simulator support, and XcodeGen.
The project uses Swift 5.9 and targets iOS 16.0 or later.

```bash
cd ios
xcodegen generate
xcodebuild -project CosmicClock.xcodeproj -scheme CosmicClock \
  -sdk iphonesimulator -configuration Debug build
```

- Bundle id: `com.lukesteuber.cosmicclock`
- Display name: Cosmic Clock
- Deployment target: iOS 16.0

For a device build, select your Apple development team by setting
`DEVELOPMENT_TEAM` in `ios/project.yml` before generating the project, or pass
`DEVELOPMENT_TEAM=YOUR_TEAM_ID` to `xcodebuild`. The setting is empty by default.
Signing changes made only in Xcode are overwritten the next time XcodeGen runs.

## Maintenance notes

- The static rings are hard-coded for the **2026 epoch** (event dates,
  retrograde windows, the moon-phase reference date, and the 365-day divisor).
  This is a 2026 edition: time travel stays in 2026, while live mode follows
  the device clock. Event and retrograde data is not maintained for 2027 or
  later years.
- The near-earth-asteroid ring uses NASA's NEO feed via `DEMO_KEY`, which is
  heavily rate-limited and frequently returns nothing; the ring soft-fails to
  an error/dim state when that happens. Setting `NASA_API_KEY` on the
  aggregator server enables that server to use a key with a higher rate limit.

## License

MIT. See [LICENSE](LICENSE).
