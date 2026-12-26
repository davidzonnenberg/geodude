# Geodude

Geography practice app: countries, capitals, flags and shapes on a zoomable map. Installable PWA, works offline.

## Run it on the homeserver

```sh
docker compose up -d --build
sudo tailscale serve --bg --https=8448 http://127.0.0.1:3007
```

Open the server's Tailscale address on port 8448 and choose "Add to Home screen". Progress is stored on each device and synced through the server.

## Update

`git pull && docker compose up -d --build`. When files are added to `public/`, add them to `sw.js` too.

`npm run data` rebuilds `public/data.js`. After that, `node scripts/flags.js` redraws the flag sheets.

## Data

Map: world-atlas (Natural Earth). Countries: world-countries (ODbL). Flags: flag-icons (MIT). Libraries: d3-geo and topojson-client (ISC).

## Code

`public/app.js` holds the map, the quizzes and the games. `public/home.js` holds the tabs, presets, training packs and score board. `public/learn.js` holds the review, mix-up drills and atlas, `public/sync.js` the sync.

## Sync and backup

The app keeps `state.json` in the `data` volume (nginx accepts a PUT for it) and merges it on each device, with one backup per weekday (`day-0.json` is Sunday). There are no accounts: every device that can open the app shares the same progress, unless sync is turned off in its settings. Keep it on the tailnet.

## High scores

One record per region, question type and answer type, for full rounds only. First-try accuracy decides, and time breaks ties (the clock stops while an answer is shown). Medals: bronze from 70%, silver from 90%, gold at 100%.
