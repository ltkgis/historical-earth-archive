# Primary-Source Visual History of Earth, 1826–Present

A public GIS archive for georeferenced historical photographs and films. Visitors can explore pins on a MapLibre map or 3D globe, compare a historic view with modern Street View / satellite / Earth, and contribute new material under a mandatory rights attestation.

## What is public

- Interactive map, filters, time slider, then-versus-now drawer, click-to-enlarge photo lightbox, and a Filter by map view control whose pills turn green, yellow, or red from the in-view pin count
- Full-bleed map canvas with semi-transparent frosted panels for the filter list, photo detail, toolbar, timeline, and map controls
- Free basemaps: US High-Res Aerial (USGS imagery over global satellite), USGS Imagery + Topo, USGS Topo, Global Satellite, and OpenStreetMap
- Optional Annual NLCD land cover overlay for regional zooms, plus a scale bar, north arrow, and pin clustering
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

The Summit Inn / Cloudcroft Collection adds 11 owner-verified exterior photographs of Summit Inn / Keystone Cabins at 103 Chipmunk Ave, Cloudcroft, NM. Use the collection button to zoom to those camera viewpoints. Photos are bundled under `public/photos/summit-inn/`.
