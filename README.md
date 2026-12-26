# Sandip Campus Map (v3)

One-angle 3D campus map for Sandip University, Nashik, with an events mode for Kalakumbh 2027 (AIU South-West Zone UNIFEST).

    npm install
    npm run dev        # work on it
    npm run build      # make the website in dist/

## Change things without touching code

| To change | Edit |
|---|---|
| App name (screens, page title and installed app) | `src/data/app.json` |
| Creator credit and portfolio link (`credit`) | `src/data/app.json` |
| Places and their positions | `src/data/places.json` |
| Festival schedule | `src/data/events.json` |
| Phone numbers | `src/data/help.json` |
| Travel directions and bus fares | `src/data/reach.json` |
| FAQs | `src/data/faq.json` |
| Ads on the billboard | `src/data/billboard.json`, pictures in `public/ads/` |
| Any other text, in all six languages | `src/lib/i18n.ts` |

### Fixing a "Soon" place
Places with `"confirmed":false` show as dashed dummy pins and offer no walking route.
1. Open the app with `/?pick` at the end of the address and tap the right spot. The position is shown and copied.
2. Paste it over `lat` and `lng` for that place in `src/data/places.json`.
3. Remove `"confirmed":false`.

### Changing the billboard ads
The billboard stands on the construction land behind the Stationery Shop. A tap on it opens the ad in full size.
1. Put the picture in `public/ads/`. A wide 16:9 picture (1280 x 720) fills the screen; other shapes get dark edges.
2. Add a line to `ads` in `src/data/billboard.json`: `image`, `text` (read aloud for blind visitors) and `link` (leave it empty for no button).
3. `seconds` is how long each ad stays. With one ad, nothing changes. No new map picture is needed.

To move or resize the board itself, change `billboard` in `scripts/scene/geometry.js` and run `npm run render`.

## Opening animation
`src/ui/Intro.tsx` shows `public/simba.gif` and the credit while the map loads, then the camera flies through the clouds, along the highway, and lands at University Gate (first visit) or over the campus. The land fills the whole map picture, and the map can never be moved past its edge (`limits` and `inside` in `src/ui/MapView.tsx`). The clouds in `public/sky/` are drawn by `node scripts/render-clouds.mjs`. A tap skips it, and `hold` in `src/App.tsx` is how many seconds it stays. Phones set to reduced motion go straight to the map.

## QR signs
Open `/?posters` **on the live website** and print. Scanning one opens the map from that gate or venue.

## The 3D picture
The campus is one level surface, except the climb from Foundation Gate to the fountain (`LEVEL` in `scripts/scene/terrain.js`). Real hills (`dem.js`) appear only outside it, and there is a bank around the Convocation Ground.
To change it: `geometry.js` has buildings, roads, walls, construction sites and food courts; `terrain.js` has ground levels; `scene.js` has the models.
After any change run `npm run render`, because the pins use heights saved with the picture.

Places with the category `closed` (the pit and construction sites) show a warning and never get a walking route.

Buildings, roads and trees are described in `scripts/scene/`. `npm run render` redraws the picture (needs Chrome).
`node scripts/check-routes.mjs` checks that every place can be reached on foot, that no road has a gap, and that no road runs through a building.
`node scripts/check-overlay.mjs` draws the roads and buildings over a satellite picture, to find mismatches.
`node scripts/render-map.mjs top x0 y0 x1 y1` draws part of the campus from straight above.

On phones, `src/ui/Sheet.tsx` is the panel that follows the finger and `src/lib/back.ts` makes the Back button close one thing at a time.

`node scripts/place-pictures.mjs` cuts the small picture of every place (`public/places/`) out of the finished campus picture. Run it after a new render or after moving a place. The colours are the first line of `src/style.css`.

Roads and some outlines © OpenStreetMap contributors (ODbL). Elevation: Copernicus GLO-30 DEM, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA.
