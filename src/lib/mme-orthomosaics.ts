import { readFile } from "node:fs/promises";
import publicSafe from "@/data/mme-public-safe.json";
import type { MmeMap, MmeReviewGate } from "@/lib/mme-types";

export type { MmeMap, MmeReviewGate };

const STORE_CATALOG = "/cursor/stores/store-4bd03e91-b22f-4f52-b783-02ba9584880d/mme-orthomosaics/mme_64_catalog.json";
const BUCKET = /^[0-9a-f]-tiles\.mapsmadeeasy\.com$/;
const MAP_ID = /^[a-f0-9]{32}$/;
const GATES = new Set<MmeReviewGate>(["public_safe", "client_utility", "private_personal_gpw", "private_cultural_restricted"]);
const PRIVATE_GATES = new Set<MmeReviewGate>(["private_personal_gpw", "private_cultural_restricted"]);
const ACCOUNT_HASH = "2bbffb3a745a416f932aa2a556e26225";

let cached: { at: number; maps: MmeMap[]; source: "store" | "public_safe" } | null = null;

export function mmePublicMode() {
  return process.env.MME_PUBLIC_MODE === "1";
}

function asNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseMap(raw: unknown): MmeMap | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const mapId = typeof row.map_id === "string" ? row.map_id : "";
  const bucket = typeof row.tile_bucket === "string" ? row.tile_bucket : "";
  const gate = row.review_gate;
  if (!MAP_ID.test(mapId) || !BUCKET.test(bucket) || typeof gate !== "string" || !GATES.has(gate as MmeReviewGate)) return null;
  const bounds = Array.isArray(row.bounds) && row.bounds.length === 2 ? row.bounds as MmeMap["bounds"] : null;
  const bbox = Array.isArray(row.bbox_wsen) && row.bbox_wsen.length === 4 ? row.bbox_wsen as MmeMap["bbox_wsen"] : null;
  const center = Array.isArray(row.center) && row.center.length === 2 ? row.center as MmeMap["center"] : null;
  return {
    map_id: mapId,
    title: typeof row.title === "string" ? row.title : "Orthomosaic",
    date_taken: typeof row.date_taken === "string" ? row.date_taken : null,
    date_created: typeof row.date_created === "string" ? row.date_created : null,
    source_images: asNumber(row.source_images),
    tile_bucket: bucket,
    tms: true,
    bounds: bounds && bounds.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((n) => typeof n === "number")) ? bounds : null,
    bbox_wsen: bbox && bbox.every((n) => typeof n === "number") ? bbox : null,
    center: center && center.every((n) => typeof n === "number") ? center : null,
    default_zoom: asNumber(row.default_zoom),
    min_zoom: asNumber(row.min_zoom),
    max_zoom: asNumber(row.max_zoom),
    review_gate: gate as MmeReviewGate,
    has_dem: row.has_dem === true,
    dem_bucket: typeof row.dem_bucket === "string" && BUCKET.test(row.dem_bucket) ? row.dem_bucket : null,
    dem_min_elev: asNumber(row.dem_min_elev),
    dem_max_elev: asNumber(row.dem_max_elev),
    dem_elev_units: typeof row.dem_elev_units === "string" ? row.dem_elev_units : null,
    dem_min_zoom: asNumber(row.dem_min_zoom),
    dem_max_zoom: asNumber(row.dem_max_zoom),
    dem_max_native_zoom: asNumber(row.dem_max_native_zoom),
    dem_colormap: Array.isArray(row.dem_colormap) ? row.dem_colormap.filter((color): color is string => typeof color === "string") : [],
    dem_colormap_stops: Array.isArray(row.dem_colormap_stops) ? row.dem_colormap_stops.filter((stop): stop is number => typeof stop === "number") : [],
  };
}

const MONTHS: Record<string, number> = {
  January: 1, February: 2, March: 3, April: 4, May: 5, June: 6,
  July: 7, August: 8, September: 9, October: 10, November: 11, December: 12,
  "Jan.": 1, "Feb.": 2, "Mar.": 3, "Apr.": 4, "Aug.": 8, "Sept.": 9, "Sep.": 9, "Oct.": 10, "Nov.": 11, "Dec.": 12,
};

/** Keep the list title date aligned with Maps Made Easy date_taken. Two catalog titles drifted: Summit Inn (6/26 vs June 25) and Town of Bayshore (4/22/2012 vs April 21, 2021). */
export function reconcileMmeFlightDate(map: MmeMap): MmeMap {
  const taken = map.date_taken?.match(/^([A-Za-z.]+)\s+(\d{1,2}),\s+(\d{4})/);
  const titleDate = map.title.match(/^(.*?)(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/);
  if (!taken || !titleDate) return map;
  const month = MONTHS[taken[1]];
  const day = Number(taken[2]);
  const year = Number(taken[3]);
  if (!month || !day || !year) return map;
  const titleMonth = Number(titleDate[2]);
  const titleDay = Number(titleDate[3]);
  const titleYear = Number(titleDate[4]);
  if (titleMonth === month && titleDay === day && titleYear === year) return map;
  return { ...map, title: `${titleDate[1]}${month}/${day}/${year}` };
}

function visibleMaps(maps: MmeMap[]) {
  if (!mmePublicMode()) return maps;
  return maps.filter((map) => !PRIVATE_GATES.has(map.review_gate));
}

async function readStoreMaps(): Promise<MmeMap[] | null> {
  const path = process.env.MME_CATALOG_PATH || STORE_CATALOG;
  try {
    const parsed = JSON.parse(await readFile(path, "utf8")) as { maps?: unknown[] };
    const maps = (parsed.maps ?? []).map(parseMap).filter((map): map is MmeMap => Boolean(map)).map(reconcileMmeFlightDate);
    return maps.length ? maps : null;
  } catch {
    return null;
  }
}

export async function loadMmeMaps(): Promise<{ maps: MmeMap[]; source: "store" | "public_safe"; privateIncluded: boolean }> {
  if (cached && Date.now() - cached.at < 10 * 60_000) {
    const maps = visibleMaps(cached.maps);
    return { maps, source: cached.source, privateIncluded: maps.some((map) => PRIVATE_GATES.has(map.review_gate)) };
  }
  const storeMaps = await readStoreMaps();
  const fallback = (publicSafe.maps as unknown[]).map(parseMap).filter((map): map is MmeMap => map !== null && map.review_gate === "public_safe").map(reconcileMmeFlightDate);
  const source = storeMaps ? "store" : "public_safe";
  const maps = storeMaps ?? fallback;
  cached = { at: Date.now(), maps, source };
  const visible = visibleMaps(maps);
  return { maps: visible, source, privateIncluded: visible.some((map) => PRIVATE_GATES.has(map.review_gate)) };
}

export async function findMmeMap(mapId: string) {
  if (!MAP_ID.test(mapId)) return null;
  const { maps } = await loadMmeMaps();
  return maps.find((map) => map.map_id === mapId) ?? null;
}

export function mmeTileUrl(bucket: string, mapId: string, z: number, x: number, y: number, layer: "rgb" | "dem" = "rgb") {
  const file = layer === "dem" ? `${y}-dem.png` : `${y}.png`;
  return `https://s3-us-west-1.amazonaws.com/${bucket}/${x}/${ACCOUNT_HASH}/${mapId}/${z}/${x}/${file}`;
}

export function isMmeBucket(bucket: string) {
  return BUCKET.test(bucket);
}
