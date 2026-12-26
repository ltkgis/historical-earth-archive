import { readFile } from "node:fs/promises";
import path from "node:path";

type Bbox = { west: number; south: number; east: number; north: number };
type Collection = { type: "FeatureCollection"; features: GeoJSON.Feature[] };

const FILES = {
  counties: "cb_2023_us_county_5m.geojson",
  states: "cb_2023_us_state_5m.geojson",
} as const;

const cache = globalThis as unknown as { censusBoundaries?: Partial<Record<keyof typeof FILES, Collection>> };

function ringsOf(geometry: GeoJSON.Geometry | null): number[][][] {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return geometry.coordinates;
  if (geometry.type === "MultiPolygon") return geometry.coordinates.flat();
  return [];
}

function featureBbox(feature: GeoJSON.Feature): Bbox | null {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const ring of ringsOf(feature.geometry)) {
    for (const position of ring) {
      const lon = Number(position[0]);
      const lat = Number(position[1]);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      west = Math.min(west, lon);
      south = Math.min(south, lat);
      east = Math.max(east, lon);
      north = Math.max(north, lat);
    }
  }
  if (!Number.isFinite(west)) return null;
  return { west, south, east, north };
}

function overlaps(a: Bbox, b: Bbox) {
  return a.west <= b.east && a.east >= b.west && a.south <= b.north && a.north >= b.south;
}

function asCollection(value: unknown): Collection | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Collection;
  if (!Array.isArray(record.features) || !record.features.length) return null;
  return { type: "FeatureCollection", features: record.features };
}

async function load(kind: keyof typeof FILES): Promise<Collection> {
  cache.censusBoundaries ??= {};
  const hit = cache.censusBoundaries[kind];
  if (hit) return hit;
  const candidates = [
    path.join(process.cwd(), "public", "data", FILES[kind]),
    path.join(process.cwd(), ".next", "standalone", "public", "data", FILES[kind]),
    path.join(process.cwd(), "data", FILES[kind]),
  ];
  for (const file of candidates) {
    try {
      const parsed = asCollection(JSON.parse(await readFile(file, "utf8")));
      if (parsed) {
        cache.censusBoundaries[kind] = parsed;
        return parsed;
      }
    } catch {
      // Try the next deployed location.
    }
  }
  throw new Error("Census boundary file is missing.");
}

export async function censusBoundaries(kind: keyof typeof FILES, bbox: Bbox | null): Promise<Collection> {
  const collection = await load(kind);
  if (!bbox) return collection;
  return {
    type: "FeatureCollection",
    features: collection.features.filter((feature) => {
      const bounds = featureBbox(feature);
      return bounds ? overlaps(bounds, bbox) : false;
    }),
  };
}
