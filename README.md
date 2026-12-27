<p align="center"><img src="docs/banner.webp" alt="Sandip Campus Map: the whole campus in 3D, shown on three phones" width="100%"></p>

<p align="center">
  <b>A 3D map that walks visitors to the right place at Sandip University, Nashik.</b><br>
  Built for the AIU Vice Chancellors' Meet (12–13 January 2027) and Kalakumbh 2027 (3–7 February 2027),<br>and useful on every other day too.
</p>

<p align="center">
  <a href="#what-it-does">What it does</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#change-things-without-code">Change things</a> ·
  <a href="#the-3d-campus">The 3D campus</a> ·
  <a href="#before-the-event">Before the event</a>
</p>

---

## From the clouds to the campus

<img src="docs/opening.webp" alt="The opening: a lion walks above the clouds, then the camera flies over the land to University Gate" width="260" align="right">

The app opens in the sky. While the map loads, a lion walks above drifting clouds. Then the camera dives through them, follows the highway and lands at University Gate, where the visitor is welcomed.

One tap later, the whole campus is in view.

- The land runs to every edge, so nobody can drag or zoom off the map.
- A tap skips the opening.
- Phones set to reduced motion go straight to the map.

**75** places · **32** events · **7** venues · **6** languages

<br clear="right">

## What it does

<p align="center"><img src="docs/screens.webp" alt="Four phone screens: the map, the events page, a venue and a walking route" width="100%"></p>

| | |
|---|---|
| **Find anything** | Search buildings, hostels, food, gates, parking and events, or slide through the filters. |
| **Walk there** | A route along the real campus roads, with distance and minutes. |
| **Know where you are** | Use the phone's location, or scan a QR sign on campus. |
| **Follow the festival** | A clear schedule by day and time, numbered like the venues on the map, showing what is on right now. |
| **Reach the campus** | Directions from bus stands, the railway station and airports. |
| **Get help fast** | Emergency numbers and festival contacts, one tap to call. |
| **Stay safe** | The deep pit and construction sites are marked "No entry" and never get a route. |
| **Use your own language** | English, हिंदी, मराठी, मैथिली, ಕನ್ನಡ and कोंकणी. |
| **Work without internet** | Once saved on the phone, everything opens offline. It can be installed like an app. |

### Every screen has its own layout

<p align="center"><img src="docs/desktop.webp" alt="The computer layout: a side panel beside the full campus map" width="100%"></p>

Phone, upright tablet, phone held sideways, and computer. On phones, panels follow the finger and the Back button closes one thing at a time.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev       # work on it, with live changes
npm run build     # make the finished website in dist/
npm run preview   # look at the finished website
```

`dist/` is a plain website with no server or database, so any static host can serve it. Location, installing and offline use need an `https` address.

## Change things without code

| To change | Edit |
|---|---|
| App name, everywhere it appears | [`src/data/app.json`](src/data/app.json) |
| Creator credit and portfolio link | `credit` in [`src/data/app.json`](src/data/app.json) |
| Places and their positions | [`src/data/places.json`](src/data/places.json) |
| Festival schedule | [`src/data/events.json`](src/data/events.json) |
| Phone numbers | [`src/data/help.json`](src/data/help.json) |
| Travel directions and bus fares | [`src/data/reach.json`](src/data/reach.json) |
| Questions and answers | [`src/data/faq.json`](src/data/faq.json) |
| Sponsor boards on the cricket ground | [`src/data/sponsors.json`](src/data/sponsors.json), pictures in `public/ads/` |
| Ads on the billboard | [`src/data/billboard.json`](src/data/billboard.json), pictures in `public/ads/` |
| All other text, in six languages | [`src/lib/i18n.ts`](src/lib/i18n.ts) |
| Colours | the `:root` line at the top of [`src/style.css`](src/style.css) |

### Give a "Soon" place its real spot

Places with `"confirmed":false` show a "Soon" label and offer no route.

1. Open the app with `/?pick` at the end of the address and tap the right spot. The position is shown and copied.
2. Paste it over `lat` and `lng` for that place in `places.json`.
3. Remove `"confirmed":false`.
4. Run `node scripts/place-pictures.mjs` to make its picture.

### Change the billboard ads

The billboard stands on the construction land behind the Stationery Shop. A tap on it opens the ad in full size.
1. Put the picture in `public/ads/`. A wide 16:9 picture (1280 x 720) fills the screen; other shapes get dark edges.
2. Add a line to `ads` in `src/data/billboard.json`: `image`, `text` (read aloud for blind visitors) and `link` (leave it empty for no button).
3. `seconds` is how long each ad stays. With one ad, nothing changes. No new map picture is needed.

To move or resize the board itself, change `billboard` in `scripts/scene/geometry.js` and run `npm run render`, then `node scripts/place-pictures.mjs`.

### Change the sponsor boards on the cricket ground

1. Put the pictures in `public/ads/`: 1080 x 480 for a board on the grass (the app slants it), 1280 x 320 for the upright boards along the boundary.
2. Change the lists in `src/data/sponsors.json`: `boards` are the three on the grass (left, front, right), `ring` repeats along the boundary. No new map picture is needed.

To move or resize them, change `sponsors` in `scripts/scene/geometry.js`.

### Change the golf carts' tour

Two carts drive round the campus and wait at each stop. Tap one to follow it. The road points (`VIA`), the stops (`STOPS`, ids from `places.json`) and the cart itself are in `scripts/render-cart.mjs`; speed and waiting time are in `src/ui/carts.ts`.
Run `node scripts/render-cart.mjs` after a change there, and after every `npm run render`, so that trees and buildings still cover the carts correctly.

### Hidden addresses

| Address | What it does |
|---|---|
| `/?posters` | Printable QR signs for every gate and venue |
| `/?from=university-gate` | Opens the map at that place. This is what the QR signs use. |
| `/?pick` | Shows the position of any spot you tap |

## The 3D campus

Nothing here is a photo. The campus is modelled in code with [three.js](https://threejs.org), drawn once in high quality, and cut into tiles. Phones only move a finished picture, so the map stays smooth on slow ones too.

```mermaid
flowchart LR
  A["Buildings, roads and land<br>scripts/scene"] --> B["npm run render<br>one 8192 px picture"]
  B --> C["64 map tiles<br>public/map"]
  B --> D["Heights and camera angle<br>src/data"]
  C --> E["App"]
  D --> E
  C --> F["Place pictures<br>public/places"] --> E
```

| File in `scripts/scene/` | Holds |
|---|---|
| `geometry.js` | Buildings, roads, walls, construction sites and food courts |
| `terrain.js` | Ground levels. The campus is level, except the climb from Foundation Gate to the fountain. |
| `ground.js` | Painted ground, fields and the countryside around the campus |
| `scene.js` | The detailed models |

After changing any of them:

```sh
node scripts/check-routes.mjs     # every place reachable, no gaps, no road through a building
npm run render                    # draw the campus again (needs Chrome)
node scripts/place-pictures.mjs   # cut the place pictures again
```

<details>
<summary><b>More tools</b></summary>
<br>

| Command | What it does |
|---|---|
| `node scripts/render-map.mjs top x0 y0 x1 y1` | Draws part of the campus from straight above |
| `node scripts/check-overlay.mjs` | Lays roads and buildings over a satellite picture, to find mismatches |
| `node scripts/render-clouds.mjs` | Draws the clouds of the opening again |

</details>

<details>
<summary><b>Where things are in the app</b></summary>
<br>

| File | Job |
|---|---|
| `src/App.tsx` | Screens, search, events, help and what opens when |
| `src/ui/MapView.tsx` | The map: moving, zooming, pins, routes and locked edges |
| `src/ui/Sheet.tsx` | The phone panel that follows the finger |
| `src/ui/Intro.tsx` | The opening |
| `src/ui/Schedule.tsx`, `src/ui/Faq.tsx` | The festival schedule, and the questions and answers |
| `src/ui/Reach.tsx` | How to reach the campus |
| `src/ui/Plane.tsx` | The plane that pulls the university flag. `node scripts/render-plane.mjs` draws it again, and the logo is `public/plane/logo.webp`. |
| `src/lib/geo.ts` | Positions and walking routes |
| `src/lib/back.ts` | The phone's Back button |
| `src/sw.js` | Offline use |

Made with React, TypeScript and Vite.

</details>

## Before the event

- [ ] Put the website online
- [ ] Set the real spots for the 7 "Soon" places
- [ ] Update the schedule after the Managers' Meeting
- [ ] Have native speakers check the languages
- [ ] Walk the campus with one Android phone and one iPhone
- [ ] Print the QR signs from `/?posters` **on the live website**, because the codes use the address you print from

## Credits

Created by **[tejasjadhav.design](https://www.tejasjadhav.design)**.

Roads and some outlines © OpenStreetMap contributors (ODbL). Elevation: Copernicus GLO-30 DEM, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA.
