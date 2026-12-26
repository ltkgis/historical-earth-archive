# Historical Earth Archive

From Street Corners to Deep Sky.

A public GIS archive for georeferenced historical photographs and films. Visitors can explore pins on a MapLibre map or 3D globe, compare a historic view with modern Street View / satellite / Earth, and contribute new material under a mandatory rights attestation.

## What is public

- Interactive map, filters, time slider, then-versus-now drawer, click-to-enlarge photo lightbox, and a Filter by map view control whose pills turn green, yellow, or red from the in-view pin count
- Full-bleed map canvas with semi-transparent frosted panels for the filter list, photo detail, toolbar, timeline, and map controls
- Phone screens under 768px keep a compact header and a collapsed Filters & Timeline handle so most of the map stays visible; desktop panels can be collapsed out of the way
- Free basemaps: High-Res Aerial (Esri z19), USGS Imagery Only (z16), USGS Imagery + Topo, USGS Topo, Global Satellite, and OpenStreetMap. The desktop toolbar stays on one row with Basemaps, Regional Orthos, Collections, and GIS Tools menus
- Optional Annual NLCD land cover overlay for regional zooms, with a year swipe and A/B toggle while zoomed to 13.5 or closer, plus a scale bar, north arrow, pin clustering, pin labels from zoom 8, and a cluster list
- Film / Video pins play inline with an HTML5 player, and moving clips can carry a route track with a live marker synced to playback
- Measure tool for geodesic distance and area, with imperial units shown first and metric units alongside
- 3D Terrain relief from free AWS Terrarium / USGS 3DEP elevation tiles, with the compass following bearing and pitch
- World Switcher for Earth, Moon, Mars, Sky, and more worlds, including Venus landers, Titan, Europa, Vesta, Bennu, and Ryugu, using NASA Trek CTX and MOLA, USGS Astrogeology, and CDS HiPS imagery
- Timothy King's Mexican Canyon Trestle Milky Way photographs on Earth and in Sky, plus optional Matterport 3D walkthroughs on pins
- Sunspot Scenic Byway scale-model solar system pins on Earth, with Launch buttons that open the matching planet globe
- Clean Map hides the chrome so the map or globe fills the screen, with a small strip to bring tools back
- A collapsible Guide panel asks “What do you want to do?” and opens color-coded mini-apps for photos, uploads, songs, stories, GIS analysis, worlds, Create My Map, and local events. Home Map returns to the clean globe in one click. Route lines and the filter pills stay off until you ask for them.
- Struthers and LTKAK story pins open the Scrollytelling StoryMap directly: the article on the left, a live 3D map on the right that flies from stop to stop as you scroll. Substack stories use a Substack orange source badge; X Articles use the black-and-white X badge.
- Free US and world vector layers sit beside raster imagery in the GIS Analysis mini-app, with a Raster / Vector filter. Create My Map can save a permalink, export a PNG, and open a Post to X intent. Community events appear on the map and in a pull-up calendar with .ics downloads.
- Where Things Are Made supply-chain arcs, Culture & Media, USGS historical topos, OpenHistoricalMap, Allmaps overlays, USGS 3DEP bare-earth LiDAR with an aerial swipe, Then & Now, 3D tours, cartographic PDF, exact-angle share links, and GPX export
- Black-and-white LTK GIS Consulting attribution. The archive stays free.
- Contributor credit and honor roll
- Digitize guide and batch GeoJSON contribution
- `GET /api/items.geojson`, `/api/items.kml`, and `/api/items.csv` for QGIS, ArcGIS, Google Earth, and Python
- Category filters for scientific repeat photography, family archives, and civic / property / land-use evidence
- Versioned import schema `1.0` at `/api/schema`
- Private local GeoJSON overlay that never leaves the browser

New contributions stay in the moderation queue until an admin approves them.

## Local run

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open http://127.0.0.1:3000

On this machine the app uses PGlite in `.pglite/`. The first admin unlock creates `.local-admin-key`. Do not commit that file.

## Published hosting

The published app uses Postgres (`DATABASE_URL`) because local disk does not persist. Admin actions read `ARCHIVE_ADMIN_KEY` from the host environment.

## Seed data

The opening pins are verified public-domain photographs and one public-domain film from USGS, the Library of Congress, the National Archives, and related institutional holdings. Thumbnails are bundled under `public/seed/`.

The Summit Inn / Cloudcroft Collection adds 11 owner-verified exterior photographs of Summit Inn / Keystone Cabins at 103 Chipmunk Ave, Cloudcroft, NM. Those historical photos are credited to Stephen Ronquillo-Fiddler, who shared them with Timothy King / Summit Inn. Use the collection button to zoom to those camera viewpoints. Photos are bundled under `public/photos/summit-inn/`.

Timothy King's September 1996 photograph of Agathla Peak from U.S. Route 163 is bundled at `public/media/timothy-king/agathla-peak-1996-09.jpg`. The approved pin is community verified, with a camera cone looking west-northwest toward the summit.

Timothy King's December 3, 2011 bald eagle video from Glenwood Avenue at I-680 in Youngstown, Ohio is bundled at `public/media/youngstown-glenwood-eagle-2011-12-03.mp4`, with poster frame `public/media/youngstown-glenwood-eagle-2011-12-03.jpg`. The approved pin is community verified, with a short northbound approach track along Glenwood Avenue.
