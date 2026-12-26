import type { SkySurvey, WorldId } from "./worlds";

const TREK: Partial<Record<WorldId, { body: string; layer: string }>> = {
  moon: { body: "Moon", layer: "LRO_WAC_Mosaic_Global_303ppd_v02" },
  mars: { body: "Mars", layer: "Mars_Viking_MDIM21_ClrMosaic_global_232m" },
  mercury: { body: "Mercury", layer: "Mercury_MESSENGER_MDIS_Basemap_LOI_Mosaic_Global_166m" },
};

const USGS: Partial<Record<WorldId, { map: string; layer: string; format: string }>> = {
  moon: { map: "/maps/earth/moon_simp_cyl.map", layer: "LROC_WAC", format: "image/jpeg" },
  mars: { map: "/maps/mars/mars_simp_cyl.map", layer: "MDIM21_color", format: "image/jpeg" },
  mercury: { map: "/maps/mercury/mercury_simp_cyl.map", layer: "MESSENGER", format: "image/jpeg" },
  venus: { map: "/maps/venus/venus_simp_cyl.map", layer: "MAGELLAN", format: "image/jpeg" },
  jupiter: { map: "/maps/jupiter/jupiter_simp_cyl.map", layer: "CASSINI", format: "image/jpeg" },
  saturn: { map: "/maps/saturn/saturn_simp_cyl.map", layer: "CASSINI", format: "image/jpeg" },
  uranus: { map: "/maps/uranus/uranus_simp_cyl.map", layer: "JHT_VOYAGER_HST", format: "image/png" },
  neptune: { map: "/maps/neptune/neptune_simp_cyl.map", layer: "JHT_VOYAGER", format: "image/png" },
  pluto: { map: "/maps/pluto/pluto_simp_cyl.map", layer: "NEWHORIZONS_PLUTO_MOSAIC", format: "image/png" },
  ceres: { map: "/maps/asteroid_belt/ceres_simp_cyl.map", layer: "Ceres_FC_global", format: "image/png" },
  titan: { map: "/maps/saturn/titan_simp_cyl.map", layer: "Titan_ISS_Controlled_Mosaic", format: "image/jpeg" },
  europa: { map: "/maps/jupiter/europa_simp_cyl.map", layer: "GALILEO_VOYAGER", format: "image/jpeg" },
  vesta: { map: "/maps/asteroid_belt/vesta_simp_cyl.map", layer: "Dawn_HAMO_global", format: "image/jpeg" },
  bennu: { map: "/maps/asteroid_belt/bennu_simp_cyl.map", layer: "Bennu_Global_Mosaic", format: "image/png" },
  ryugu: { map: "/maps/asteroid_belt/ryugu_simp_cyl.map", layer: "Ryugu_tvf_mosaic", format: "image/png" },
};

const HIPS: Record<SkySurvey, string> = {
  mellinger: "CDS/P/Mellinger/color",
  dss2: "CDS/P/DSS2/color",
  "2mass": "CDS/P/2MASS/color",
};

export const WORLD_ATTRIBUTION: Record<WorldId, string> = {
  earth: "",
  moon: "NASA LRO WAC / NASA Trek, USGS LROC",
  mars: "NASA Viking MDIM 2.1 color mosaic / NASA Trek, USGS MDIM21_color",
  sky: "CDS HiPS: Mellinger optical, DSS2, 2MASS",
  mercury: "NASA MESSENGER / NASA Trek, USGS",
  venus: "NASA Magellan / USGS Astrogeology",
  jupiter: "NASA Cassini / USGS Astrogeology",
  saturn: "NASA Cassini / USGS Astrogeology",
  uranus: "NASA Voyager 2 / HST / USGS Astrogeology",
  neptune: "NASA Voyager 2 / USGS Astrogeology",
  pluto: "NASA New Horizons / USGS Astrogeology",
  ceres: "NASA Dawn / USGS Astrogeology",
  titan: "NASA Cassini ISS / USGS Astrogeology",
  europa: "NASA Galileo / Voyager / USGS Astrogeology",
  vesta: "NASA Dawn HAMO / USGS Astrogeology",
  bennu: "NASA OSIRIS-REx / USGS Astrogeology",
  ryugu: "JAXA Hayabusa2 / USGS Astrogeology",
};

export const WORLD_MAXZOOM: Record<WorldId, number> = {
  earth: 19,
  moon: 8,
  mars: 12,
  sky: 12,
  mercury: 8,
  venus: 8,
  jupiter: 7,
  saturn: 7,
  uranus: 6,
  neptune: 6,
  pluto: 7,
  ceres: 8,
  titan: 7,
  europa: 7,
  vesta: 8,
  bennu: 7,
  ryugu: 7,
};

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return cached;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });
  imageCache.set(url, pending);
  return pending;
}

function usgsUrl(world: WorldId, bbox: [number, number, number, number], width: number, height: number): string | null {
  const spec = USGS[world];
  if (!spec) return null;
  const [west, south, east, north] = bbox;
  return (
    "https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=" +
    spec.map +
    "&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=" +
    spec.layer +
    "&STYLES=&SRS=EPSG:4326&BBOX=" +
    `${west},${south},${east},${north}` +
    `&WIDTH=${width}&HEIGHT=${height}&FORMAT=${spec.format}`
  );
}

function hipsUrl(survey: SkySurvey, ra: number, dec: number, fov: number, width: number, height: number): string {
  return (
    "https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=" +
    encodeURIComponent(HIPS[survey]) +
    `&width=${width}&height=${height}&fov=${fov}&projection=CAR&ra=${ra}&dec=${dec}&coordsys=icrs&inverse_longitude=true&format=jpg`
  );
}

export function worldMosaicUrl(world: WorldId, survey: SkySurvey = "dss2"): string | null {
  if (world === "earth" || world === "sky") return null;
  return usgsUrl(world, [-180, -90, 180, 90], 2048, 1024);
}

async function brightenIfDark(image: HTMLImageElement, survey: SkySurvey): Promise<HTMLImageElement> {
  const gamma = survey === "mellinger" ? 0.48 : 0.55;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return image;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.round(255 * (data[i] / 255) ** gamma));
    data[i + 1] = Math.min(255, Math.round(255 * (data[i + 1] / 255) ** gamma));
    data[i + 2] = Math.min(255, Math.round(255 * (data[i + 2] / 255) ** gamma));
  }
  ctx.putImageData(pixels, 0, 0);
  return loadImage(canvas.toDataURL("image/jpeg", 0.9));
}

function mercatorYToLat(y: number): number {
  const n = Math.PI - 2 * Math.PI * y;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

function tileBounds(z: number, x: number, y: number) {
  const n = 2 ** z;
  return {
    west: (x / n) * 360 - 180,
    east: ((x + 1) / n) * 360 - 180,
    north: mercatorYToLat(y / n),
    south: mercatorYToLat((y + 1) / n),
  };
}

function trekTileUrl(world: WorldId, eqZoom: number, row: number, col: number): string | null {
  const spec = TREK[world];
  if (!spec) return null;
  return `https://trek.nasa.gov/tiles/${spec.body}/EQ/${spec.layer}/1.0.0/default/default028mm/${eqZoom}/${row}/${col}.jpg`;
}

async function canvasJpeg(draw: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void): Promise<ArrayBuffer> {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  draw(ctx, canvas);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error("tile encode failed"))), "image/jpeg", 0.86);
  });
  return blob.arrayBuffer();
}

function readPixels(image: HTMLImageElement): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

async function warpEquirectPatch(
  image: HTMLImageElement,
  patch: { west: number; south: number; east: number; north: number },
  tile: { west: number; south: number; east: number; north: number },
  z: number,
  x: number,
  y: number,
): Promise<ArrayBuffer> {
  const source = readPixels(image);
  return canvasJpeg((ctx) => {
    const n = 2 ** z;
    const out = ctx.createImageData(256, 256);
    const latSpan = patch.north - patch.south || 1;
    const lonSpan = patch.east - patch.west || 1;
    for (let py = 0; py < 256; py += 1) {
      const lat = mercatorYToLat((y + (py + 0.5) / 256) / n);
      const v = (patch.north - lat) / latSpan;
      for (let px = 0; px < 256; px += 1) {
        const lon = tile.west + ((px + 0.5) / 256) * (tile.east - tile.west);
        const u = (lon - patch.west) / lonSpan;
        const sx = Math.max(0, Math.min(source.width - 1, u * source.width - 0.5));
        const syy = Math.max(0, Math.min(source.height - 1, v * source.height - 0.5));
        const x0 = Math.floor(sx);
        const y0 = Math.floor(syy);
        const x1 = Math.min(source.width - 1, x0 + 1);
        const y1 = Math.min(source.height - 1, y0 + 1);
        const tx = sx - x0;
        const ty = syy - y0;
        const sample = (x: number, y: number, channel: number) => source.data[(y * source.width + x) * 4 + channel];
        const di = (py * 256 + px) * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          const top = sample(x0, y0, channel) * (1 - tx) + sample(x1, y0, channel) * tx;
          const bottom = sample(x0, y1, channel) * (1 - tx) + sample(x1, y1, channel) * tx;
          out.data[di + channel] = Math.round(top * (1 - ty) + bottom * ty);
        }
        out.data[di + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
  });
}

async function trekMercatorTile(world: WorldId, z: number, x: number, y: number): Promise<ArrayBuffer> {
  const tile = tileBounds(z, x, y);
  const eqZoom = Math.max(0, Math.min(world === "moon" ? 8 : 7, z));
  const cols = 2 ** (eqZoom + 1);
  const rows = 2 ** eqZoom;
  const col0 = Math.max(0, Math.floor(((tile.west + 180) / 360) * cols));
  const col1 = Math.min(cols - 1, Math.floor(((tile.east + 180 - 1e-9) / 360) * cols));
  const row0 = Math.max(0, Math.floor(((90 - tile.north) / 180) * rows));
  const row1 = Math.min(rows - 1, Math.floor(((90 - tile.south - 1e-9) / 180) * rows));
  const mosaic = document.createElement("canvas");
  mosaic.width = (col1 - col0 + 1) * 256;
  mosaic.height = (row1 - row0 + 1) * 256;
  const mctx = mosaic.getContext("2d");
  if (!mctx) throw new Error("Canvas unavailable");
  let loaded = 0;
  const needed = (row1 - row0 + 1) * (col1 - col0 + 1);
  for (let row = row0; row <= row1; row += 1) {
    for (let col = col0; col <= col1; col += 1) {
      const url = trekTileUrl(world, eqZoom, row, col);
      if (!url) continue;
      try {
        const image = await loadImage(url);
        mctx.drawImage(image, (col - col0) * 256, (row - row0) * 256);
        loaded += 1;
      } catch {
        // incomplete Trek coverage falls back to the USGS color mosaic
      }
    }
  }
  if (loaded < needed) throw new Error("Incomplete Trek coverage");
  const patch = {
    west: (col0 / cols) * 360 - 180,
    east: ((col1 + 1) / cols) * 360 - 180,
    north: 90 - (row0 / rows) * 180,
    south: 90 - ((row1 + 1) / rows) * 180,
  };
  const image = await loadImage(mosaic.toDataURL("image/jpeg", 0.9));
  return warpEquirectPatch(image, patch, tile, z, x, y);
}

async function equirectTile(
  urlFor: (eqZoom: number, row: number, col: number) => string,
  tileSize: number,
  maxEqZoom: number,
  z: number,
  x: number,
  y: number,
): Promise<ArrayBuffer> {
  const tile = tileBounds(z, x, y);
  const eqZoom = Math.max(0, Math.min(maxEqZoom, z + 1));
  const cols = 2 ** (eqZoom + 1);
  const rows = 2 ** eqZoom;
  const col0 = Math.max(0, Math.floor(((tile.west + 180) / 360) * cols));
  const col1 = Math.min(cols - 1, Math.floor(((tile.east + 180 - 1e-9) / 360) * cols));
  const row0 = Math.max(0, Math.floor(((90 - tile.north) / 180) * rows));
  const row1 = Math.min(rows - 1, Math.floor(((90 - tile.south - 1e-9) / 180) * rows));
  const mosaic = document.createElement("canvas");
  mosaic.width = (col1 - col0 + 1) * tileSize;
  mosaic.height = (row1 - row0 + 1) * tileSize;
  const mctx = mosaic.getContext("2d");
  if (!mctx) throw new Error("Canvas unavailable");
  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = "high";
  let loaded = 0;
  const needed = (row1 - row0 + 1) * (col1 - col0 + 1);
  for (let row = row0; row <= row1; row += 1) {
    for (let col = col0; col <= col1; col += 1) {
      try {
        const image = await loadImage(urlFor(eqZoom, row, col));
        mctx.drawImage(image, (col - col0) * tileSize, (row - row0) * tileSize, tileSize, tileSize);
        loaded += 1;
      } catch {
        // missing coverage falls through to the coarser mosaic
      }
    }
  }
  if (loaded < needed) throw new Error("Incomplete equirectangular coverage");
  const patch = {
    west: (col0 / cols) * 360 - 180,
    east: ((col1 + 1) / cols) * 360 - 180,
    north: 90 - (row0 / rows) * 180,
    south: 90 - ((row1 + 1) / rows) * 180,
  };
  const image = await loadImage(mosaic.toDataURL("image/jpeg", 0.9));
  return warpEquirectPatch(image, patch, tile, z, x, y);
}

async function marsCtxTile(z: number, x: number, y: number): Promise<ArrayBuffer> {
  return equirectTile(
    (eqZoom, row, col) => `https://astro.arcgis.com/arcgis/rest/services/OnMars/CTX/MapServer/tile/${eqZoom}/${row}/${col}`,
    512,
    12,
    z,
    x,
    y,
  );
}

async function marsMolaTile(z: number, x: number, y: number): Promise<ArrayBuffer> {
  return equirectTile(
    (eqZoom, row, col) => `https://trek.nasa.gov/tiles/Mars/EQ/Mars_MGS_MOLA_ClrShade_merge_global_463m/1.0.0/default/default028mm/${eqZoom}/${row}/${col}.jpg`,
    256,
    7,
    z,
    x,
    y,
  );
}

async function usgsMercatorTile(world: WorldId, z: number, x: number, y: number): Promise<ArrayBuffer> {
  const tile = tileBounds(z, x, y);
  const pad = Math.max(0.15, (tile.east - tile.west) * 0.04);
  const bbox: [number, number, number, number] = [
    Math.max(-180, tile.west - pad),
    Math.max(-90, tile.south - pad),
    Math.min(180, tile.east + pad),
    Math.min(90, tile.north + pad),
  ];
  const url = usgsUrl(world, bbox, 256, 256);
  if (!url) throw new Error("No USGS mosaic");
  const image = await loadImage(url);
  return warpEquirectPatch(
    image,
    { west: bbox[0], south: bbox[1], east: bbox[2], north: bbox[3] },
    tile,
    z,
    x,
    y,
  );
}

async function skyMercatorTile(survey: SkySurvey, z: number, x: number, y: number): Promise<ArrayBuffer> {
  const tile = tileBounds(z, x, y);
  if (z <= 3) {
    const mosaic = await brightenIfDark(await loadImage(hipsUrl(survey, 0, 0, 360, 2048, 1024)), survey);
    return warpEquirectPatch(mosaic, { west: -180, south: -90, east: 180, north: 90 }, tile, z, x, y);
  }
  const ra = (((tile.west + tile.east) / 2) + 360) % 360;
  const dec = (tile.north + tile.south) / 2;
  const fov = Math.min(360, Math.max(tile.east - tile.west, tile.north - tile.south) * 1.2);
  const image = await brightenIfDark(await loadImage(hipsUrl(survey, ra, dec, fov, 256, 256)), survey);
  const halfLon = fov / 2;
  const halfLat = fov / 2;
  return warpEquirectPatch(
    image,
    {
      west: (tile.west + tile.east) / 2 - halfLon,
      east: (tile.west + tile.east) / 2 + halfLon,
      north: Math.min(90, dec + halfLat),
      south: Math.max(-90, dec - halfLat),
    },
    tile,
    z,
    x,
    y,
  );
}

export async function loadWorldTile(
  world: WorldId,
  survey: SkySurvey,
  z: number,
  x: number,
  y: number,
  shade = false,
): Promise<ArrayBuffer> {
  if (world === "sky") return skyMercatorTile(survey, z, x, y);
  if (world === "mars") {
    if (shade) {
      try {
        return await marsMolaTile(z, x, y);
      } catch {
        return usgsMercatorTile(world, z, x, y);
      }
    }
    try {
      return await trekMercatorTile(world, z, x, y);
    } catch {
      return usgsMercatorTile(world, z, x, y);
    }
  }
  if (TREK[world]) {
    try {
      return await trekMercatorTile(world, z, x, y);
    } catch {
      return usgsMercatorTile(world, z, x, y);
    }
  }
  return usgsMercatorTile(world, z, x, y);
}

export function parseWorldTileUrl(url: string): { world: WorldId; survey: SkySurvey; shade: boolean; z: number; x: number; y: number } | null {
  const match = url.match(/^worldtile:\/\/([a-z0-9]+)\/(mellinger|dss2|2mass)\/(color|mola)\/(\d+)\/(\d+)\/(\d+)/);
  if (!match) return null;
  return {
    world: match[1] as WorldId,
    survey: match[2] as SkySurvey,
    shade: match[3] === "mola",
    z: Number(match[4]),
    x: Number(match[5]),
    y: Number(match[6]),
  };
}
