[简体中文](README.md) · [English](README.en.md)

# Sim Racing Fuel Calculator

[Open the calculator](https://fuel.hwangzhun.com/)

Plan starting fuel, pit stops and driver rotations for timed or lap-based races in ACC, iRacing, AMS2 and other racing simulators. The calculator runs in the browser and supports English and Simplified Chinese.

## Quick start

1. The safety margin defaults to 2 laps. Choose a timed race and enter the duration and average lap time, or select a lap race and enter the lap count.
2. Enter fuel per lap and tank capacity. Optionally add a safety margin of 0–10 laps. A blank margin counts as zero until reload. Enter 0 to keep it at zero. Use the header menu to choose litres, US gallons or imperial gallons.
3. Click **Calculate**. START shows the initial load. Each PIT entry shows the fuel to add before the first lap of that stint. Changing race inputs clears the results until you calculate again.
4. The browser remembers your setup, including the driver roster. **Reset** restores defaults (including the 2-lap margin) and retains language and unit preferences. In-race progress fields are temporary.

## Strategies and pit rules

- Compare full-tank non-stop, minimum stops and full margin. A plan is unavailable if it violates fuel, window or driver constraints. Different plans may coincide.
- Enter the required stop count when enabling pit rules. A stop occurs after completing the specified lap. Both ends of the pit window are inclusive. Blank endpoints mean lap 1 and the penultimate lap. Extra stops may occur outside the window. Minimum refill applies to each stop, defaults to zero when blank and excludes the starting load. Fuel left in the tank carries over. ◆ marks stops inside the window.
- In endurance mode enter at least two distinct comma-separated driver names and an average lap time. Drivers rotate at every stop. Leave the stint limit blank or enter zero for unlimited driving time. A positive limit caps consecutive driving minutes. The calculator does not enforce cumulative driver limits or require every driver to take a turn.
- In the race Gantt chart, drag a white handle, use arrow keys or select a PIT number and apply a lap. Add or remove stops, or restore automatic scheduling. Invalid edits preserve the previous plan. The driver chart shows estimated driving time and rest gaps.
- Manual edits last until you change inputs, switch plan or session, or reload. Copy the strategy or export a PNG poster to keep it. Each PNG includes all stints in one image. The default width is 1080 pixels. Very long posters scale down to fit browser canvas limits. Copies and posters include driver names.

## In-race planning and second screen

Select **In race** and enter the state at lap end before refuelling. Fill in completed laps, current fuel, stops made and time or laps left. Use recent pace and consumption, then click **Calculate**. Blank progress counters count as zero.

Keep the pit window in absolute race laps. Enter stops already served in the window and elapsed driving minutes if a stint cap applies. NOW represents current fuel. A zero-lap NOW stint means pit immediately. PIT numbers restart for the remaining plan. Driver totals cover only the remaining distance.

**Race display** supports fullscreen and a detached window. Allow pop-ups and keep the main page open for updates. Start, pause or reset the timer and advance stints manually. A lap race without a lap time has no countdown. The display does not read game telemetry or change race inputs.

## Calculation model

- Timed laps equal duration divided by average lap time, rounded up. Exact expiry adds no extra lap. Lap time supports milliseconds.
- Tank range is the number of whole laps a tank can cover. Minimum fuel is lap count times consumption. The requested margin adds fuel to the final stint without extending the race. A warning or fallback appears if the margin cannot fit.
- One US gallon equals 3.785411784 L. One imperial gallon equals 4.54609 L. Inputs are stored in litres. Changing display units preserves the original quantity.
- Estimates assume constant pace and consumption, with no formation lap, pit time loss or game-specific finish rules. Limits are one million laps and 1,000 stops.

## Analytics and privacy

Only `https://fuel.hwangzhun.com` loads Umami. Do Not Track and Global Privacy Control opt out. Local previews, file URLs and other origins skip analytics. Set `UMAMI_WEBSITE_ID` to your Umami website ID in the Pages production build environment. Rebuild and redeploy after each change. An unset or blank value disables analytics. The ID is public in the generated HTML. For a different origin or tracker URL, update `setupAnalytics()` in `script.js`.

Custom events include locale, unit and session. They exclude driver names, raw fuel inputs, search text, clipboard contents and poster images. Reset the local setup on shared devices.

| Event | Meaning |
|---|---|
| `fuel-calculation` | One success or invalid result per Calculate click, with race mode and an error field identifier when applicable |
| `race-mode-change`, `session-change`, `rule-toggle`, `fuel-reset` | Race format, session, rule toggles and reset |
| `strategy-select`, `pit-edit` | Plan selection and pit edits, including restore |
| `strategy-copy`, `poster-preview`, `poster-download-click` | Copy success or manual fallback, preview and download intent. Saving the file cannot be confirmed |
| `display-action` | Display, timer, stint and fullscreen controls |
| `view-change`, `language-change`, `unit-change` | Navigation and preferences |
| `bop-*` | Load source and status, track, class, search result count and refresh |

Up to 30 events wait in memory during tracker startup. A failed load discards them without blocking calculations. Opening ACC BOP separately requests Low Fuel Motorsport data. The browser caches it for seven days and supports manual refresh.

## Development and deployment

Open `index.html` directly for offline fuel calculations, or use Node.js and npm.

```bash
npm ci
npm test
npm run dev
npm run build
npm run preview
```

Run development and preview servers separately. Deploy the contents of `dist/` to a static host. The Vite build copies the classic scripts to preserve local file support. The UI lives in `index.html`, `styles.css` and `script.js`. Calculation logic and Node tests live in `strategy.js` and `strategy.test.js`.

## License

See the [license notice in the Chinese README](README.md#许可).

### Icons and sharing

After editing the SVG sources in `icon/`, run `npm run generate:icons` to refresh `icon/generated/` and `favicon.ico`. The build does this automatically. Include these files and `site.webmanifest` when hosting the source tree directly. The generator maps the outline color `#020d12` to white for dark backgrounds. For another domain, update the absolute `og:image` and `twitter:image` URLs in `index.html`.
