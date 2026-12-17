# se-asia-2026 · Where's Ab?

A one-page tracker for Ab's trip through Thailand and Vietnam (17 Dec 2026 to 10 Jan 2027).
The top of the page works out where he is right now, where he's sleeping tonight and what's next.
The page colour follows the time of day where he is. Then every flight with live status, and a map that follows the route from Los Angeles
and back, with pins for each day's highlights.

## Where it lives

Live page: https://fringe-create.github.io/se-asia-2026/

GitHub Pages publishes the `main` branch from the repo root. The page has `noindex` set, so search
engines are asked not to list it. Anyone with the link can open it.

## Updating it from the road

Everything lives in **`trip.yml`**. You never need to touch the other files.

On your phone (GitHub app or github.com in the browser):

1. Open the repo and tap `trip.yml`.
2. Tap the pencil (Edit).
3. Change what you need. Common edits:
   - **Leave the family a note at the top of the page:** `note: "Signal is patchy in the mountains, all good."`
   - **Change where you're sleeping:** find the day and edit its `sleep:` line.
   - **Change plans for a day:** edit its `plan:` line, or the `big:` list of highlights.
   - **A flight changes:** edit it in the `flights:` section. Each leg has its own entry with
     the local time at that airport (add `+08:00` for Hong Kong, `+09:00` for Tokyo, `-08:00` for LA).
     The flights board, the map plane and the "In the air" banner all read from here.
   - **A drive or train time changes:** edit the `moves:` section. Times are Thailand/Vietnam time.
   - **Add a map pin:** under a day, add a line to its `pins:` list, e.g.
     `- { name: Night market, icon: food, lat: 18.79, lon: 98.99 }`. Long-press a spot in
     Google Maps to get its lat, lon. Icons: peak, elephant, balloon, temple, food, waterfall,
     kayak, bike, boat, lantern, sunrise, museum, glove, star.
   - **Show you edited it:** change `updated:` to today's date.
4. Tap **Commit changes**. The page updates within a couple of minutes.

Rules that keep it working:

- Keep the spaces at the start of each line exactly as they are. Never use tabs.
- If your text has a colon (`:`) in it, put the whole thing in double quotes.
- Dates look like `2026-12-24`, times like `13:25` (24-hour).

If you make a typo the top of the page says the trip details couldn't be loaded. Open `trip.yml`
again and fix it. GitHub's **History** button shows your last good version.

## Checking a date ahead of time

Add `?now=` to the address to see the page as it will look at a given moment (Thailand/Vietnam time):

`https://fringe-create.github.io/se-asia-2026/?now=2026-12-22T10:00`

## What's in here

| File | What it is |
|---|---|
| `trip.yml` | The trip: stops, days, hotels, flights. **The only file to edit.** |
| `index.html`, `styles.css`, `app.js` | The page. |
| `assets/map.js` | The base map (Natural Earth 1:50m, Pacific-centred), generated once. |
| `assets/fonts`, `assets/vendor` | Archivo and JetBrains Mono fonts, js-yaml and Lenis, all self-hosted. |
