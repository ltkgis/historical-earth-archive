"use client";

import { memo, useEffect, useRef, useState } from "react";
import maplibregl, { GeoJSONSource, Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MediaItem } from "@/lib/types";
import type { MeasurePoint } from "@/lib/measure";
import { bearingAlongRoute, interpolateAlongRoute, type RouteCoord } from "@/lib/route";
import type { RelatedPlace } from "@/lib/types";
import { type SkySurvey, type WorldId } from "@/lib/worlds";
import { WORLD_ATTRIBUTION, WORLD_MAXZOOM, loadWorldTile, parseWorldTileUrl, worldMosaicUrl } from "@/lib/world-tiles";
import { htmcTileUrl, lidarTileUrl, type LidarFunction } from "@/lib/historic-maps";
import { supplyArcs } from "@/lib/supply";
import type { SupplyChain } from "@/lib/types";
import { WarpedMapLayer } from "@allmaps/maplibre";
import { bufferPolygon } from "@/lib/music-atlas";

let worldProtocolReady = false;

function ensureWorldProtocol() {
  if (worldProtocolReady) return;
  maplibregl.addProtocol("worldtile", async (params) => {
    const parsed = parseWorldTileUrl(params.url);
    if (!parsed) throw new Error("Unknown world tile");
    const data = await loadWorldTile(parsed.world, parsed.survey, parsed.z, parsed.x, parsed.y, parsed.shade);
    return { data };
  });
  worldProtocolReady = true;
}

const COLORS: Record<string, string> = {
  exact_georeferenced: "#0f7a4d",
  community_verified: "#1d5f9a",
  candidate: "#b7791f",
  unplaced: "#6d4aa8",
};

export type Basemap = "esri-imagery" | "us-aerial" | "usgs-imagery-topo" | "usgs-topo" | "satellite" | "osm" | "political";
export type OrthoLayer = "none" | "swiss" | "france" | "netherlands" | "spain" | "japan" | "gibs";

export const BASEMAPS: { id: Basemap; label: string }[] = [
  { id: "esri-imagery", label: "High-Res Aerial (Esri z19)" },
  { id: "us-aerial", label: "USGS Imagery Only (z16)" },
  { id: "usgs-imagery-topo", label: "USGS Imagery + Topo" },
  { id: "usgs-topo", label: "USGS Topo" },
  { id: "satellite", label: "Global Satellite" },
  { id: "osm", label: "OpenStreetMap" },
  { id: "political", label: "Political Boundaries" },
];

export const ORTHO_LAYERS: { id: OrthoLayer; label: string }[] = [
  { id: "none", label: "No regional ortho" },
  { id: "swiss", label: "swisstopo Switzerland" },
  { id: "france", label: "IGN France" },
  { id: "netherlands", label: "PDOK Netherlands" },
  { id: "spain", label: "PNOA Spain" },
  { id: "japan", label: "GSI Japan" },
  { id: "gibs", label: "NASA GIBS" },
];

export const NLCD_YEARS = Array.from({ length: 2025 - 1985 + 1 }, (_, index) => 1985 + index);
export const USGS_NATIVE_MAX_ZOOM = 16;
export const NLCD_MAX_ZOOM = 13.5;
export const CLUSTER_MAX_ZOOM = 13;

const ESRI_IMAGERY = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const USGS_IMAGERY = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";
const USGS_TOPO = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}";
const EOX_SATELLITE = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg";
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const POLITICAL_TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const POLITICAL_LABELS = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}";
const SWISS_ORTHO = "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg";
const FRANCE_ORTHO = "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg";
const NL_ORTHO = "https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg";
const SPAIN_ORTHO = "https://www.ign.es/wmts/pnoa-ma?service=WMTS&request=GetTile&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&format=image/jpeg&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}";
const JAPAN_ORTHO = "https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg";
const GIBS_ORTHO = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2024-06-01/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg";
const NLCD_WMS =
  "https://www.mrlc.gov/geoserver/mrlc_Land-Cover-Native_conus_year_data/wms?service=WMS&version=1.1.1&request=GetMap&layers=Land-Cover-Native_conus_year_data&styles=&format=image/png&transparent=true&srs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}";

export type MapFocus = {
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  padding?: number | { top: number; bottom: number; left: number; right: number };
  maxZoom?: number;
  nonce: number;
};

export type MapViewState = {
  lat: number;
  lng: number;
  zoom: number;
  pitch: number;
  bearing: number;
};

export type MapBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

function rasterSource(
  tiles: string[],
  attribution: string,
  maxzoom: number,
  bounds?: [number, number, number, number],
  minzoom?: number,
): maplibregl.RasterSourceSpecification {
  return {
    type: "raster",
    tiles,
    tileSize: 256,
    maxzoom,
    attribution,
    ...(bounds ? { bounds } : {}),
    ...(minzoom !== undefined ? { minzoom } : {}),
  };
}

function styleFor(basemap: Basemap, ortho: OrthoLayer = "none"): maplibregl.StyleSpecification {
  const sources: maplibregl.StyleSpecification["sources"] = {};
  const layers: maplibregl.LayerSpecification[] = [
    { id: "background", type: "background", paint: { "background-color": basemap === "political" ? "#e7eef2" : "#1c3d4a" } },
  ];
  const usBounds: [number, number, number, number] = [-179.9, 17.5, -64.0, 71.5];
  const regional = ortho !== "none";

  if (basemap === "political") {
    sources.political = rasterSource([POLITICAL_TILES], "Esri, HERE, Garmin, © OpenStreetMap contributors", 16);
    sources.politicalLabels = rasterSource([POLITICAL_LABELS], "Esri, HERE, Garmin, © OpenStreetMap contributors", 16);
    layers.push({ id: "political", type: "raster", source: "political" });
    layers.push({ id: "political-labels", type: "raster", source: "politicalLabels" });
    return {
      version: 8,
      glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
      sources,
      layers,
    };
  }

  if (basemap !== "osm" || regional) {
    sources.eox = rasterSource(
      [EOX_SATELLITE],
      "Sentinel-2 cloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020)",
      18,
    );
    layers.push({ id: "eox", type: "raster", source: "eox" });
  }
  if (basemap === "esri-imagery") {
    sources.esriImagery = rasterSource(
      [ESRI_IMAGERY],
      "Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      19,
    );
    layers.push({ id: "esri-imagery", type: "raster", source: "esriImagery" });
  }
  if (basemap === "us-aerial" || basemap === "usgs-imagery-topo") {
    sources.usgsImagery = rasterSource(
      [USGS_IMAGERY],
      "USGS The National Map: Orthoimagery",
      USGS_NATIVE_MAX_ZOOM,
      usBounds,
    );
    layers.push({ id: "usgs-imagery", type: "raster", source: "usgsImagery" });
  }
  if (basemap === "usgs-imagery-topo") {
    sources.usgsTopo = rasterSource([USGS_TOPO], "USGS The National Map: US Topo", USGS_NATIVE_MAX_ZOOM, usBounds);
    layers.push({
      id: "usgs-topo-overlay",
      type: "raster",
      source: "usgsTopo",
      paint: { "raster-opacity": 0.42 },
    });
  }
  if (basemap === "usgs-topo") {
    sources.usgsTopo = rasterSource([USGS_TOPO], "USGS The National Map: US Topo", USGS_NATIVE_MAX_ZOOM, usBounds);
    layers.push({ id: "usgs-topo", type: "raster", source: "usgsTopo" });
  }
  if (basemap === "osm" && !regional) {
    sources.osm = rasterSource([OSM_TILES], "© OpenStreetMap contributors", 19);
    layers.push({ id: "osm", type: "raster", source: "osm" });
  }
  if (ortho === "swiss") {
    sources.ortho = rasterSource([SWISS_ORTHO], "swisstopo Swissimage", 19, [5.9, 45.8, 10.5, 47.9], 8);
    layers.push({ id: "ortho", type: "raster", source: "ortho", minzoom: 8 });
  }
  if (ortho === "france") {
    sources.ortho = rasterSource([FRANCE_ORTHO], "IGN France orthophotos", 19, [-5.5, 41.0, 9.8, 51.2], 7);
    layers.push({ id: "ortho", type: "raster", source: "ortho", minzoom: 7 });
  }
  if (ortho === "netherlands") {
    sources.ortho = rasterSource([NL_ORTHO], "PDOK luchtfoto", 19, [3.2, 50.7, 7.3, 53.6], 8);
    layers.push({ id: "ortho", type: "raster", source: "ortho", minzoom: 8 });
  }
  if (ortho === "spain") {
    sources.ortho = rasterSource([SPAIN_ORTHO], "PNOA Spain", 19, [-9.5, 35.9, 4.4, 43.9], 7);
    layers.push({ id: "ortho", type: "raster", source: "ortho", minzoom: 7 });
  }
  if (ortho === "japan") {
    sources.ortho = rasterSource([JAPAN_ORTHO], "GSI Japan seamless photo", 18, [122.9, 24.0, 146.0, 45.6], 6);
    layers.push({ id: "ortho", type: "raster", source: "ortho", minzoom: 6 });
  }
  if (ortho === "gibs") {
    sources.ortho = rasterSource([GIBS_ORTHO], "NASA GIBS MODIS Terra", 9);
    layers.push({ id: "ortho", type: "raster", source: "ortho" });
  }

  sources["terrain-dem"] = {
    type: "raster-dem",
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
    encoding: "terrarium",
    tileSize: 256,
    maxzoom: 15,
    attribution: "Terrain tiles: Mapzen, USGS 3DEP, and AWS Open Data",
  };

  return {
    version: 8,
    glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
    sources,
    layers,
  };
}

function styleForWorld(world: WorldId, survey: SkySurvey, marsShade = false): maplibregl.StyleSpecification {
  const mosaic = worldMosaicUrl(world, survey);
  return {
    version: 8,
    projection: { type: "globe" },
    glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
    sources: {
      ...(mosaic
        ? {
            mosaic: {
              type: "image" as const,
              url: mosaic,
              coordinates: [
                [-180, 85.05112878],
                [180, 85.05112878],
                [180, -85.05112878],
                [-180, -85.05112878],
              ],
            },
          }
        : {}),
      world: {
        type: "raster",
        tiles: [`worldtile://${world}/${survey}/${world === "mars" && marsShade ? "mola" : "color"}/{z}/{x}/{y}`],
        tileSize: 256,
        maxzoom: WORLD_MAXZOOM[world] ?? 8,
        attribution: world === "mars" && marsShade ? "NASA MOLA shaded relief / NASA Trek" : WORLD_ATTRIBUTION[world],
      },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": world === "sky" ? "#02040a" : "#05070c" } },
      ...(mosaic ? [{ id: "mosaic", type: "raster" as const, source: "mosaic" }] : []),
      { id: "world", type: "raster", source: "world" },
    ],
  };
}

function applyTerrain(map: Map, enabled: boolean, planetary = false) {
  if (planetary) {
    try {
      map.setTerrain(null);
    } catch {
      // planetary styles have no terrain source
    }
    applyWorldProjection(map, true, true, false);
    return;
  }
  if (!map.getSource("terrain-dem")) {
    map.addSource("terrain-dem", {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      encoding: "terrarium",
      tileSize: 256,
      maxzoom: 15,
      attribution: "Terrain tiles: Mapzen, USGS 3DEP, and AWS Open Data",
    });
  }
  if (enabled) {
    map.setProjection({ type: "mercator" });
    map.setTerrain({ source: "terrain-dem", exaggeration: 1.25 });
  } else {
    map.setTerrain(null);
    try {
      map.setProjection({ type: "mercator" });
    } catch {
      // style reload can race projection changes
    }
    map.jumpTo({ pitch: 0 });
    map.triggerRepaint();
  }
}

function destination(lon: number, lat: number, bearingDeg: number, distM: number): [number, number] {
  const radius = 6378137;
  const bearing = (bearingDeg * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lon * Math.PI) / 180;
  const angular = distM / radius;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI];
}

function conePolygon(
  item: MediaItem,
  origin?: { lon: number; lat: number; heading: number },
): GeoJSON.Feature | null {
  const lon = origin?.lon ?? item.lon;
  const lat = origin?.lat ?? item.lat;
  const heading = origin?.heading ?? item.camera_heading_deg;
  if (lat === null || lon === null || heading === null) return null;
  const fov = item.fov_deg && item.fov_deg > 8 ? item.fov_deg : 52;
  const reach = 26;
  const ring: [number, number][] = [[lon, lat]];
  for (let angle = heading - fov / 2; angle <= heading + fov / 2; angle += 4) {
    ring.push(destination(lon, lat, angle, reach));
  }
  ring.push(destination(lon, lat, heading + fov / 2, reach));
  ring.push([lon, lat]);
  return {
    type: "Feature",
    properties: { id: item.id, height: 28 },
    geometry: { type: "Polygon", coordinates: [ring] },
  };
}

function whenMapReady(map: Map, fn: () => void) {
  if (map.isStyleLoaded()) {
    fn();
    return;
  }
  map.once("style.load", fn);
  map.once("idle", fn);
}

function applyWorldProjection(map: Map, planetary: boolean, globe: boolean, terrain: boolean) {
  try {
    map.setProjection({ type: (planetary || globe) && !terrain ? "globe" : "mercator" });
    return true;
  } catch {
    return false;
  }
}

function conesGeojson(
  items: MediaItem[],
  playback: { id: string; progress: number } | null,
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: items.flatMap((item) => {
      if (playback && item.id === playback.id && item.route_coords && item.route_coords.length >= 2) {
        const [lon, lat] = interpolateAlongRoute(item.route_coords, playback.progress);
        const heading = bearingAlongRoute(item.route_coords, playback.progress);
        const feature = conePolygon(item, { lon, lat, heading });
        return feature ? [feature] : [];
      }
      const feature = conePolygon(item);
      return feature ? [feature] : [];
    }),
  };
}

function pinsGeojson(items: MediaItem[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: items
      .filter((item) => item.lat !== null && item.lon !== null)
      .map((item) => ({
        type: "Feature" as const,
        properties: {
          id: item.id,
          title: item.title,
          status: item.verification_status,
          source: item.source_url?.includes("substack") ? "substack" : item.contributor_handle === "@LTKAK" || item.source_url?.includes("x.com/") ? "x" : item.culture_kind === "song" ? "song" : "archive",
          year: item.capture_year ?? item.date_label ?? "n.d.",
          label: `${item.title} (${item.capture_year ?? item.date_label ?? "n.d."})`,
        },
        geometry: { type: "Point" as const, coordinates: [item.lon as number, item.lat as number] },
      })),
  };
}

function nlcdTileUrl(year: number): string {
  return `${NLCD_WMS}&time=${year}-01-01T00:00:00.000Z`;
}

function nearestArchivePin(map: Map, point: { x: number; y: number }, items: MediaItem[]) {
  let best: { id: string; dist: number } | null = null;
  for (const item of items) {
    if (item.lat === null || item.lon === null) continue;
    const projected = map.project([item.lon, item.lat]);
    const dist = Math.hypot(projected.x - point.x, projected.y - point.y);
    if (dist <= 18 && (!best || dist < best.dist)) best = { id: item.id, dist };
  }
  return best?.id ?? null;
}

function MapViewInner({
  items,
  localGeojson,
  globe,
  terrain,
  basemap,
  ortho,
  buildings,
  world,
  skySurvey,
  marsShade = false,
  landmarkLabels = true,
  chromeHidden = false,
  htmcOn = false,
  htmcYear = 1960,
  htmcOpacity = 0.72,
  ohmOn = false,
  ohmYear = 1935,
  iiifUrl = "",
  iiifOpacity = 0.7,
  lidarOn = false,
  lidarFunction = "Hillshade Multidirectional",
  lidarOpacity = 0.78,
  lidarSwipe = false,
  supplyChain = null,
  storyStops = [],
  showRouteLines = false,
  overlayData = null,
  dronePoints = null,
  droneTracks = null,
  droneSelectedId = null,
  onDroneSelect,
  mmeFootprints = null,
  mmeOverlay = null,
  onMmeSelect,
  atlasPins = [],
  atlasBuffer = null,
  atlasPick = false,
  onAtlasPick,
  onAtlasSelect,
  osmOverlay = false,
  eventPins = [],
  selectedEventId = null,
  studioRegions = null,
  studioPaint = {},
  studioPins = [],
  studioRoute = false,
  onOverlayClick,
  onEventSelect,
  onStudioRegion,
  initialCenter,
  initialZoom,
  relatedPlaces,
  placing,
  measuring,
  measureMode,
  measurePoints,
  focus,
  clusterPins,
  nlcdEnabled,
  nlcdYear,
  nlcdOpacity,
  nlcdSwipe,
  nlcdYearLeft,
  selectedId,
  routePlayback,
  drawingRoute,
  routeDraft,
  onSelect,
  onPlace,
  onMeasure,
  onRoutePoint,
  onZoom,
  onBounds,
  onView,
  onPlaceSelect,
  onNlcdSwipe,
}: {
  items: MediaItem[];
  localGeojson: { type: string; features?: unknown[] } | null;
  globe: boolean;
  terrain: boolean;
  basemap: Basemap;
  ortho: OrthoLayer;
  buildings: boolean;
  world: WorldId;
  skySurvey: SkySurvey;
  marsShade?: boolean;
  landmarkLabels?: boolean;
  chromeHidden?: boolean;
  htmcOn?: boolean;
  htmcYear?: number;
  htmcOpacity?: number;
  ohmOn?: boolean;
  ohmYear?: number;
  iiifUrl?: string;
  iiifOpacity?: number;
  lidarOn?: boolean;
  lidarFunction?: LidarFunction;
  lidarOpacity?: number;
  lidarSwipe?: boolean;
  supplyChain?: SupplyChain | null;
  storyStops?: RelatedPlace[];
  showRouteLines?: boolean;
  overlayData?: GeoJSON.FeatureCollection | null;
  dronePoints?: GeoJSON.FeatureCollection | null;
  droneTracks?: GeoJSON.FeatureCollection | null;
  droneSelectedId?: string | null;
  onDroneSelect?: (id: string) => void;
  mmeFootprints?: GeoJSON.FeatureCollection | null;
  mmeOverlay?: { bucket: string; demBucket: string; mapId: string; minzoom: number; maxzoom: number; opacity: number; bounds: [number, number, number, number]; showRgb: boolean; showDem: boolean; demMinzoom: number; demMaxzoom: number; demOpacity: number } | null;
  onMmeSelect?: (id: string) => void;
  atlasPins?: { id: string; kind: string; title: string; artist: string; place: string; lat: number; lng: number; rank?: number; genre?: string }[];
  atlasBuffer?: { lat: number; lng: number; miles: number } | null;
  atlasPick?: boolean;
  onAtlasPick?: (lat: number, lng: number) => void;
  onAtlasSelect?: (id: string) => void;
  osmOverlay?: boolean;
  eventPins?: { id: string; title: string; lat: number; lon: number; color?: string }[];
  selectedEventId?: string | null;
  studioRegions?: GeoJSON.FeatureCollection | null;
  studioPaint?: Record<string, string>;
  studioPins?: { id: string; title: string; lat: number; lng: number }[];
  studioRoute?: boolean;
  onOverlayClick?: (feature: { name: string; layer: string; lng: number; lat: number; props: Record<string, unknown> }) => void;
  onEventSelect?: (id: string) => void;
  onStudioRegion?: (id: string) => void;
  initialCenter?: [number, number];
  initialZoom?: number;
  relatedPlaces: RelatedPlace[];
  placing: boolean;
  measuring: boolean;
  measureMode: "distance" | "area";
  measurePoints: MeasurePoint[];
  focus: MapFocus | null;
  clusterPins: boolean;
  nlcdEnabled: boolean;
  nlcdYear: number;
  nlcdOpacity: number;
  nlcdSwipe: boolean;
  nlcdYearLeft: number;
  selectedId: string | null;
  routePlayback: { id: string; progress: number } | null;
  drawingRoute: boolean;
  routeDraft: RouteCoord[];
  onSelect: (id: string) => void;
  onPlace: (lat: number, lon: number) => void;
  onMeasure: (lat: number, lon: number) => void;
  onRoutePoint: (lon: number, lat: number) => void;
  onZoom: (zoom: number) => void;
  onBounds: (bounds: MapBounds) => void;
  onView?: (view: MapViewState) => void;
  onPlaceSelect?: (place: RelatedPlace) => void;
  onNlcdSwipe: (ratio: number) => void;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const onSelectRef = useRef(onSelect);
  const onPlaceRef = useRef(onPlace);
  const onZoomRef = useRef(onZoom);
  const onBoundsRef = useRef(onBounds);
  const onViewRef = useRef(onView);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const placingRef = useRef(placing);
  const measuringRef = useRef(measuring);
  const measureModeRef = useRef(measureMode);
  const measurePointsRef = useRef(measurePoints);
  const onMeasureRef = useRef(onMeasure);
  const itemsRef = useRef(items);
  const clusterRef = useRef(clusterPins);
  const selectedIdRef = useRef(selectedId);
  const hoverIdRef = useRef<string | null>(null);
  const routePlaybackRef = useRef(routePlayback);
  const drawingRouteRef = useRef(drawingRoute);
  const routeDraftRef = useRef(routeDraft);
  const onRoutePointRef = useRef(onRoutePoint);
  const nlcdRef = useRef({ enabled: nlcdEnabled, year: nlcdYear, opacity: nlcdOpacity });
  const nlcdSwipeRef = useRef({ active: nlcdSwipe, yearLeft: nlcdYearLeft });
  const terrainRef = useRef(terrain);
  const globeRef = useRef(globe);
  const buildingsRef = useRef(buildings);
  const worldRef = useRef(world);
  const skySurveyRef = useRef(skySurvey);
  const landmarkLabelsRef = useRef(landmarkLabels);
  const mapStyleKey = useRef("");
  const relatedPlacesRef = useRef(relatedPlaces);
  const storyStopsRef = useRef(storyStops);
  const supplyRef = useRef(supplyChain);
  const showRouteLinesRef = useRef(showRouteLines);
  const overlayRef = useRef(overlayData);
  const dronePointsRef = useRef(dronePoints);
  const droneTracksRef = useRef(droneTracks);
  const droneSelectedRef = useRef(droneSelectedId);
  const onDroneSelectRef = useRef(onDroneSelect);
  const mmeFootprintsRef = useRef(mmeFootprints);
  const mmeOverlayRef = useRef(mmeOverlay);
  const onMmeSelectRef = useRef(onMmeSelect);
  const atlasPinsRef = useRef(atlasPins);
  const atlasBufferRef = useRef(atlasBuffer);
  const atlasPickRef = useRef(atlasPick);
  const onAtlasPickRef = useRef(onAtlasPick);
  const onAtlasSelectRef = useRef(onAtlasSelect);
  const osmOverlayRef = useRef(osmOverlay);
  const eventPinsRef = useRef(eventPins);
  const selectedEventRef = useRef(selectedEventId);
  const studioRegionsRef = useRef(studioRegions);
  const studioPaintRef = useRef(studioPaint);
  const studioPinsRef = useRef(studioPins);
  const studioRouteRef = useRef(studioRoute);
  const onOverlayClickRef = useRef(onOverlayClick);
  const onEventSelectRef = useRef(onEventSelect);
  const onStudioRegionRef = useRef(onStudioRegion);
  const historicRef = useRef({ htmcOn, htmcYear, htmcOpacity, ohmOn, ohmYear, iiifUrl, iiifOpacity, lidarOn, lidarFunction, lidarOpacity, lidarSwipe });
  const lidarCompareRef = useRef<Map | null>(null);
  const lidarHostRef = useRef<HTMLDivElement | null>(null);
  const lidarCompareTileRef = useRef("");
  const [lidarSwipeRatio, setLidarSwipeRatio] = useState(0.5);
  const [mapScale, setMapScale] = useState({ width: 96, start: "0", mid: "", end: "" });
  const warpedRef = useRef<WarpedMapLayer | null>(null);
  const focusRef = useRef(focus);
  const compareMapRef = useRef<Map | null>(null);
  const compareHostRef = useRef<HTMLDivElement | null>(null);
  const [bearing, setBearing] = useState(0);
  const [pitch, setPitch] = useState(0);
  const [swipeRatio, setSwipeRatio] = useState(0.5);
  const [mapZoom, setMapZoom] = useState(1.6);
  const [clusterPopover, setClusterPopover] = useState<{
    x: number;
    y: number;
    clusterId: number;
    expansionZoom: number;
    center: [number, number];
    items: { id: string; title: string; year: string; lon: number; lat: number }[];
  } | null>(null);
  terrainRef.current = terrain;
  globeRef.current = globe;
  buildingsRef.current = buildings;
  worldRef.current = world;
  skySurveyRef.current = skySurvey;
  landmarkLabelsRef.current = landmarkLabels;
  focusRef.current = focus;
  relatedPlacesRef.current = relatedPlaces;
  storyStopsRef.current = storyStops;
  supplyRef.current = supplyChain;
  showRouteLinesRef.current = showRouteLines;
  overlayRef.current = overlayData;
  dronePointsRef.current = dronePoints;
  droneTracksRef.current = droneTracks;
  droneSelectedRef.current = droneSelectedId;
  onDroneSelectRef.current = onDroneSelect;
  mmeFootprintsRef.current = mmeFootprints;
  mmeOverlayRef.current = mmeOverlay;
  onMmeSelectRef.current = onMmeSelect;
  atlasPinsRef.current = atlasPins;
  atlasBufferRef.current = atlasBuffer;
  atlasPickRef.current = atlasPick;
  onAtlasPickRef.current = onAtlasPick;
  onAtlasSelectRef.current = onAtlasSelect;
  osmOverlayRef.current = osmOverlay;
  eventPinsRef.current = eventPins;
  selectedEventRef.current = selectedEventId;
  studioRegionsRef.current = studioRegions;
  studioPaintRef.current = studioPaint;
  studioPinsRef.current = studioPins;
  studioRouteRef.current = studioRoute;
  onOverlayClickRef.current = onOverlayClick;
  onEventSelectRef.current = onEventSelect;
  onStudioRegionRef.current = onStudioRegion;
  historicRef.current = { htmcOn, htmcYear, htmcOpacity, ohmOn, ohmYear, iiifUrl, iiifOpacity, lidarOn, lidarFunction, lidarOpacity, lidarSwipe };
  onSelectRef.current = onSelect;
  onPlaceRef.current = onPlace;
  onZoomRef.current = onZoom;
  onBoundsRef.current = onBounds;
  onViewRef.current = onView;
  onPlaceSelectRef.current = onPlaceSelect;
  placingRef.current = placing;
  measuringRef.current = measuring;
  measureModeRef.current = measureMode;
  measurePointsRef.current = measurePoints;
  onMeasureRef.current = onMeasure;
  itemsRef.current = items;
  clusterRef.current = clusterPins;
  selectedIdRef.current = selectedId;
  routePlaybackRef.current = routePlayback;
  drawingRouteRef.current = drawingRoute;
  routeDraftRef.current = routeDraft;
  onRoutePointRef.current = onRoutePoint;
  nlcdRef.current = { enabled: nlcdEnabled, year: nlcdYear, opacity: nlcdOpacity };
  nlcdSwipeRef.current = { active: nlcdSwipe && nlcdEnabled, yearLeft: nlcdYearLeft };

  const syncMarkers = (map: Map) => {
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];
    const clusteredOut = clusterRef.current && map.getZoom() <= CLUSTER_MAX_ZOOM;
    if (clusteredOut || (atlasPinsRef.current ?? []).length) return;
    const located = itemsRef.current.filter((item) => item.lat !== null && item.lon !== null);
    const screen = located.map((item) => ({ item, point: map.project([item.lon as number, item.lat as number]) }));
    const parent = screen.map((_, index) => index);
    const find = (index: number): number => (parent[index] === index ? index : (parent[index] = find(parent[index])));
    for (let i = 0; i < screen.length; i += 1) {
      for (let j = i + 1; j < screen.length; j += 1) {
        if (Math.hypot(screen[i].point.x - screen[j].point.x, screen[i].point.y - screen[j].point.y) < 28) parent[find(j)] = find(i);
      }
    }
    const groupOf = new globalThis.Map<string, number>();
    screen.forEach((entry, index) => {
      const root = find(index);
      if (screen.some((other, otherIndex) => otherIndex !== index && find(otherIndex) === root)) groupOf.set(entry.item.id, root);
    });
    const spread = new globalThis.Map<string, [number, number]>();
    for (const [id, root] of groupOf) {
      const members = screen.filter((entry) => groupOf.get(entry.item.id) === root);
      const slot = members.findIndex((entry) => entry.item.id === id);
      const cx = members.reduce((sum, entry) => sum + entry.point.x, 0) / members.length;
      const cy = members.reduce((sum, entry) => sum + entry.point.y, 0) / members.length;
      const radius = 22 + members.length * 2.4;
      const angle = (slot / members.length) * Math.PI * 2 - Math.PI / 2;
      const next = map.unproject([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
      spread.set(id, [next.lng, next.lat]);
    }
    for (const item of located) {
      const el = document.createElement("button");
      const sourceKind = item.source_url?.includes("substack") ? "substack" : item.contributor_handle === "@LTKAK" || item.source_url?.includes("x.com/") ? "x" : item.culture_kind === "song" ? "song" : "";
      el.className = sourceKind ? `pin pin-${sourceKind}` : "pin";
      el.type = "button";
      el.title = item.title;
      el.setAttribute("aria-label", item.title);
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.background = COLORS[item.verification_status] ?? COLORS.candidate;
      el.appendChild(dot);
      if (item.camera_heading_deg !== null) {
        const arrow = document.createElement("span");
        arrow.className = "arrow";
        el.appendChild(arrow);
      }
      el.addEventListener("mouseenter", () => {
        hoverIdRef.current = item.id;
        syncRoutes(map);
      });
      el.addEventListener("mouseleave", () => {
        if (hoverIdRef.current === item.id) hoverIdRef.current = null;
        syncRoutes(map);
      });
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        if (measuringRef.current) {
          const rect = map.getCanvas().getBoundingClientRect();
          const point = map.unproject([event.clientX - rect.left, event.clientY - rect.top]);
          onMeasureRef.current(point.lat, point.lng);
          return;
        }
        if (drawingRouteRef.current) {
          onRoutePointRef.current(item.lon as number, item.lat as number);
          return;
        }
        onSelectRef.current(item.id);
      });
      const marker = new maplibregl.Marker({
        element: el,
        rotation: item.camera_heading_deg ?? 0,
        rotationAlignment: "map",
        pitchAlignment: "map",
      })
        .setLngLat(spread.get(item.id) ?? [item.lon as number, item.lat as number])
        .addTo(map);
      markers.current.push(marker);
    }
  };

  const syncCones = (map: Map) => {
    const sourceId = "camera-cones";
    const fillId = "camera-cones-fill";
    const lineId = "camera-cones-line";
    const hide = clusterRef.current && map.getZoom() <= CLUSTER_MAX_ZOOM;
    const data = hide ? { type: "FeatureCollection" as const, features: [] } : conesGeojson(itemsRef.current, routePlaybackRef.current);
    const existing = map.getSource(sourceId) as GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
    } else {
      map.addSource(sourceId, { type: "geojson", data });
      map.addLayer({
        id: fillId,
        type: "fill",
        source: sourceId,
        paint: { "fill-color": "#c45c26", "fill-opacity": 0.32 },
      });
      map.addLayer({
        id: lineId,
        type: "line",
        source: sourceId,
        paint: { "line-color": "#6d311c", "line-width": 1.4 },
      });
    }
    const show3d = map.getPitch() > 15 || Boolean(map.getTerrain()) || buildingsRef.current;
    if (!map.getLayer("camera-cones-3d") && map.getSource(sourceId)) {
      map.addLayer({
        id: "camera-cones-3d",
        type: "fill-extrusion",
        source: sourceId,
        paint: {
          "fill-extrusion-color": "#e08a3c",
          "fill-extrusion-height": ["coalesce", ["get", "height"], 28],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.38,
        },
      });
    }
    if (map.getLayer("camera-cones-3d")) {
      map.setLayoutProperty("camera-cones-3d", "visibility", show3d && !hide ? "visible" : "none");
    }
  };

  const syncBuildings = (map: Map) => {
    if (worldRef.current !== "earth") return;
    if (!map.getSource("openfreemap")) {
      map.addSource("openfreemap", {
        type: "vector",
        url: "https://tiles.openfreemap.org/planet",
      });
    }
    if (!map.getLayer("buildings-3d")) {
      map.addLayer({
        id: "buildings-3d",
        type: "fill-extrusion",
        source: "openfreemap",
        "source-layer": "building",
        minzoom: 13,
        paint: {
          "fill-extrusion-color": "#d9d0c1",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.78,
        },
      });
    }
    map.setLayoutProperty("buildings-3d", "visibility", buildingsRef.current ? "visible" : "none");
    if (!map.getLayer("building-labels")) {
      map.addLayer({
        id: "building-labels",
        type: "symbol",
        source: "openfreemap",
        "source-layer": "building",
        minzoom: 15,
        layout: {
          "text-field": ["coalesce", ["get", "name"], ""],
          "text-font": ["Open Sans Regular"],
          "text-size": 11,
          "text-optional": true,
        },
        paint: {
          "text-color": "#1b1712",
          "text-halo-color": "#f6f0e4",
          "text-halo-width": 1.4,
        },
      });
    }
    map.setLayoutProperty("building-labels", "visibility", buildingsRef.current && landmarkLabelsRef.current ? "visible" : "none");
  };

  const syncPlaces = (map: Map) => {
    const data = {
      type: "FeatureCollection" as const,
      features: relatedPlacesRef.current.map((place, index) => ({
        type: "Feature" as const,
        properties: { name: place.name, snippet: place.snippet, index },
        geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
      })),
    };
    const source = map.getSource("story-places") as GeoJSONSource | undefined;
    if (source) {
      source.setData(data);
      return;
    }
    map.addSource("story-places", { type: "geojson", data });
    map.addLayer({
      id: "story-places",
      type: "circle",
      source: "story-places",
      paint: {
        "circle-radius": 7,
        "circle-color": "#8d4328",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#f6f0e4",
      },
    });
  };

  const syncPins = (map: Map) => {
    const sourceId = "archive-pins";
    const data = pinsGeojson(itemsRef.current);
    const clustered = clusterRef.current;
    const existing = map.getSource(sourceId) as GeoJSONSource | undefined;
    const existingClustered = Boolean(existing && (map.getLayer("archive-clusters") || clustered));
    if (existing && existingClustered === clustered && Boolean(map.getLayer("archive-clusters")) === clustered) {
      existing.setData(data);
    } else {
      if (map.getLayer("archive-pin-labels")) map.removeLayer("archive-pin-labels");
      if (map.getLayer("archive-cluster-count")) map.removeLayer("archive-cluster-count");
      if (map.getLayer("archive-clusters")) map.removeLayer("archive-clusters");
      if (map.getLayer("archive-unclustered")) map.removeLayer("archive-unclustered");
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      map.addSource(sourceId, {
        type: "geojson",
        data,
        cluster: clustered,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        clusterRadius: 48,
      });
      if (clustered) {
        map.addLayer({
          id: "archive-clusters",
          type: "circle",
          source: sourceId,
          filter: ["has", "point_count"],
          paint: {
            "circle-color": [
              "step",
              ["get", "point_count"],
              "#f4efe4",
              8,
              "#f3d7b0",
              16,
              "#f0c27a",
            ],
            "circle-radius": ["step", ["get", "point_count"], 16, 8, 20, 16, 26],
            "circle-stroke-width": 3,
            "circle-stroke-color": "#1b1712",
          },
        });
        map.addLayer({
          id: "archive-cluster-count",
          type: "symbol",
          source: sourceId,
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": ["Open Sans Bold"],
            "text-size": 13,
            "text-allow-overlap": true,
          },
          paint: {
            "text-color": "#1b1712",
            "text-halo-color": "#fffaf1",
            "text-halo-width": 1.4,
          },
        });
      }
      map.addLayer({
        id: "archive-unclustered",
        type: "circle",
        source: sourceId,
        filter: clustered ? ["!", ["has", "point_count"]] : ["has", "id"],
        paint: {
          "circle-radius": 6,
          "circle-color": [
            "match",
            ["get", "source"],
            "substack",
            "#FF6719",
            "x",
            "#0F1419",
            "song",
            "#7C3AED",
            ["match",
              ["get", "status"],
              "exact_georeferenced",
              COLORS.exact_georeferenced,
              "community_verified",
              COLORS.community_verified,
              "unplaced",
              COLORS.unplaced,
              COLORS.candidate,
            ],
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": clustered ? 1 : 0,
          "circle-stroke-opacity": clustered ? 1 : 0,
        },
      });
      map.addLayer({
        id: "archive-pin-labels",
        type: "symbol",
        source: sourceId,
        minzoom: 8,
        filter: clustered ? ["!", ["has", "point_count"]] : ["has", "id"],
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["Open Sans Regular"],
          "text-size": 12,
          "text-anchor": "top",
          "text-offset": [0, 0.85],
          "text-max-width": 14,
          "text-allow-overlap": false,
          "text-optional": true,
          "text-padding": 4,
        },
        paint: {
          "text-color": "#1b1712",
          "text-halo-color": "#f6f0e4",
          "text-halo-width": 1.8,
          "text-halo-blur": 0.2,
        },
      });
    }
    if (!map.getLayer("archive-pin-labels") && map.getSource(sourceId)) {
      map.addLayer({
        id: "archive-pin-labels",
        type: "symbol",
        source: sourceId,
        minzoom: 8,
        filter: clustered ? ["!", ["has", "point_count"]] : ["has", "id"],
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["Open Sans Regular"],
          "text-size": 12,
          "text-anchor": "top",
          "text-offset": [0, 0.85],
          "text-max-width": 14,
          "text-allow-overlap": false,
          "text-optional": true,
          "text-padding": 4,
        },
        paint: {
          "text-color": "#1b1712",
          "text-halo-color": "#f6f0e4",
          "text-halo-width": 1.8,
          "text-halo-blur": 0.2,
        },
      });
    }
    if (map.getLayer("archive-pin-labels")) {
      map.setLayoutProperty("archive-pin-labels", "visibility", landmarkLabelsRef.current ? "visible" : "none");
    }
    const showDots = clustered && map.getZoom() <= CLUSTER_MAX_ZOOM;
    if (map.getLayer("archive-unclustered")) {
      map.setPaintProperty("archive-unclustered", "circle-opacity", showDots ? 1 : 0);
      map.setPaintProperty("archive-unclustered", "circle-stroke-opacity", showDots ? 1 : 0);
    }
  };

  const syncNlcd = (map: Map) => {
    if (worldRef.current !== "earth") return;
    const sourceId = "nlcd-landcover";
    const layerId = "nlcd-landcover";
    const { enabled, year, opacity } = nlcdRef.current;
    const visible = enabled && map.getZoom() <= NLCD_MAX_ZOOM;
    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
    if (!visible) return;
    map.addSource(sourceId, {
      type: "raster",
      tiles: [nlcdTileUrl(year)],
      tileSize: 256,
      attribution: "Annual NLCD, USGS / MRLC",
    });
    const before = map.getLayer("camera-cones-fill") ? "camera-cones-fill" : undefined;
    map.addLayer(
      {
        id: layerId,
        type: "raster",
        source: sourceId,
        paint: { "raster-opacity": opacity },
      },
      before,
    );
  };

  const syncLocal = (map: Map, local: { type: string; features?: unknown[] } | null) => {
    const sourceId = "local-preview";
    const layerId = "local-preview-circles";
    if (map.getLayer(layerId)) map.removeLayer(layerId);
    if (map.getSource(sourceId)) map.removeSource(sourceId);
    if (!local) return;
    map.addSource(sourceId, { type: "geojson", data: local as GeoJSON.GeoJSON });
    map.addLayer({
      id: layerId,
      type: "circle",
      source: sourceId,
      paint: {
        "circle-radius": 7,
        "circle-color": "#6d4aa8",
        "circle-stroke-width": 2,
        "circle-stroke-color": "#ffffff",
      },
    });
  };

  const syncMeasure = (map: Map) => {
    const points = measurePointsRef.current;
    const coordinates = points.map((point) => [point.lon, point.lat] as [number, number]);
    const features: GeoJSON.Feature[] = coordinates.map((coordinate, index) => ({
      type: "Feature",
      properties: { index },
      geometry: { type: "Point", coordinates: coordinate },
    }));
    if (coordinates.length >= 2) {
      features.push({
        type: "Feature",
        properties: { kind: "path" },
        geometry: { type: "LineString", coordinates },
      });
    }
    if (measureModeRef.current === "area" && coordinates.length >= 3) {
      features.push({
        type: "Feature",
        properties: { kind: "area" },
        geometry: { type: "Polygon", coordinates: [[...coordinates, coordinates[0]]] },
      });
      features.push({
        type: "Feature",
        properties: { kind: "close" },
        geometry: { type: "LineString", coordinates: [coordinates[coordinates.length - 1], coordinates[0]] },
      });
    }
    const data = { type: "FeatureCollection" as const, features };
    const source = map.getSource("measure-geom") as GeoJSONSource | undefined;
    if (source) {
      source.setData(data);
    } else {
      map.addSource("measure-geom", { type: "geojson", data });
      map.addLayer({
        id: "measure-fill",
        type: "fill",
        source: "measure-geom",
        filter: ["==", ["get", "kind"], "area"],
        paint: { "fill-color": "#8d4328", "fill-opacity": 0.22 },
      });
      map.addLayer({
        id: "measure-line",
        type: "line",
        source: "measure-geom",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#f4d27a", "line-width": 4 },
      });
      map.addLayer({
        id: "measure-vertices",
        type: "circle",
        source: "measure-geom",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 6,
          "circle-color": "#f6f0e4",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#8d2f2f",
        },
      });
    }
    map.getCanvas().style.cursor =
      measuringRef.current || placingRef.current || drawingRouteRef.current ? "crosshair" : "";
    if (measuringRef.current) map.doubleClickZoom.disable();
    else map.doubleClickZoom.enable();
  };

  const syncRoutes = (map: Map) => {
    const selected = selectedIdRef.current;
    const hover = hoverIdRef.current;
    const playback = routePlaybackRef.current;
    const features: GeoJSON.Feature[] = [];
    for (const item of itemsRef.current) {
      const coords = item.route_coords;
      if (!coords || coords.length < 2) continue;
      const active = item.id === selected || item.id === hover || item.id === playback?.id;
      if (!showRouteLinesRef.current && !active) continue;
      features.push({
        type: "Feature",
        properties: { id: item.id, kind: "track", active: active ? 1 : 0 },
        geometry: { type: "LineString", coordinates: coords },
      });
      features.push({
        type: "Feature",
        properties: { id: item.id, kind: "end", active: active ? 1 : 0 },
        geometry: { type: "Point", coordinates: coords[coords.length - 1] },
      });
    }
    const draft = routeDraftRef.current;
    if (draft.length >= 2) {
      features.push({
        type: "Feature",
        properties: { id: "draft", kind: "track", active: 1 },
        geometry: { type: "LineString", coordinates: draft },
      });
    }
    for (const point of draft) {
      features.push({
        type: "Feature",
        properties: { id: "draft", kind: "draft", active: 1 },
        geometry: { type: "Point", coordinates: point },
      });
    }
    const data = { type: "FeatureCollection" as const, features };
    const source = map.getSource("archive-routes") as GeoJSONSource | undefined;
    if (source) {
      source.setData(data);
    } else {
      map.addSource("archive-routes", { type: "geojson", data });
      map.addLayer({
        id: "archive-routes-line",
        type: "line",
        source: "archive-routes",
        filter: ["all", ["==", ["get", "kind"], "track"], ["==", ["get", "active"], 0]],
        paint: {
          "line-color": "#3ec6d8",
          "line-width": 3,
          "line-opacity": 0.72,
          "line-dasharray": [1.4, 1.1],
        },
      });
      map.addLayer({
        id: "archive-routes-line-active",
        type: "line",
        source: "archive-routes",
        filter: ["all", ["==", ["get", "kind"], "track"], ["==", ["get", "active"], 1]],
        paint: {
          "line-color": "#f0b429",
          "line-width": 5.5,
          "line-opacity": 0.96,
        },
      });
      map.addLayer({
        id: "archive-routes-end",
        type: "circle",
        source: "archive-routes",
        filter: ["==", ["get", "kind"], "end"],
        paint: {
          "circle-radius": ["case", ["==", ["get", "active"], 1], 7, 5],
          "circle-color": ["case", ["==", ["get", "active"], 1], "#f0b429", "#3ec6d8"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#f6f0e4",
        },
      });
      map.addLayer({
        id: "archive-routes-draft",
        type: "circle",
        source: "archive-routes",
        filter: ["==", ["get", "kind"], "draft"],
        paint: {
          "circle-radius": 5,
          "circle-color": "#f6f0e4",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#c47b12",
        },
      });
    }

    const playItem = playback
      ? itemsRef.current.find((item) => item.id === playback.id)
      : undefined;
    const playCoords = playItem?.route_coords;
    const playPoint =
      playback && playCoords && playCoords.length >= 2
        ? interpolateAlongRoute(playCoords, playback.progress)
        : null;
    const playData = {
      type: "FeatureCollection" as const,
      features: playPoint
        ? [{
            type: "Feature" as const,
            properties: { id: playback?.id ?? "" },
            geometry: { type: "Point" as const, coordinates: playPoint },
          }]
        : [],
    };
    const playSource = map.getSource("archive-route-playhead") as GeoJSONSource | undefined;
    if (playSource) {
      playSource.setData(playData);
    } else {
      map.addSource("archive-route-playhead", { type: "geojson", data: playData });
      map.addLayer({
        id: "archive-route-playhead",
        type: "circle",
        source: "archive-route-playhead",
        paint: {
          "circle-radius": 8,
          "circle-color": "#fff4c2",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#c45c26",
        },
      });
    }
  };

  const syncDrones = (map: Map) => {
    const points = dronePointsRef.current;
    const tracks = droneTracksRef.current;
    const selected = droneSelectedRef.current;
    if (!points) {
      for (const id of ["drone-clusters", "drone-cluster-count", "drone-points", "drone-tracks", "drone-track-selected"]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      }
      return;
    }
    const pointSource = map.getSource("drone-points") as GeoJSONSource | undefined;
    if (pointSource) pointSource.setData(points);
    else {
      map.addSource("drone-points", { type: "geojson", data: points, cluster: true, clusterMaxZoom: 8, clusterRadius: 46 });
      map.addLayer({
        id: "drone-clusters",
        type: "circle",
        source: "drone-points",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#dbeafe",
          "circle-radius": ["step", ["get", "point_count"], 16, 20, 20, 60, 26],
          "circle-stroke-width": 3,
          "circle-stroke-color": "#1e3a8a",
        },
      });
      map.addLayer({
        id: "drone-cluster-count",
        type: "symbol",
        source: "drone-points",
        filter: ["has", "point_count"],
        layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Open Sans Bold"], "text-size": 12 },
        paint: { "text-color": "#1e3a8a", "text-halo-color": "#ffffff", "text-halo-width": 1.2 },
      });
      map.addLayer({
        id: "drone-points",
        type: "circle",
        source: "drone-points",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-radius": 6,
          "circle-color": "#2563EB",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
    }
    const trackData = tracks ?? { type: "FeatureCollection" as const, features: [] };
    const trackSource = map.getSource("drone-tracks") as GeoJSONSource | undefined;
    if (trackSource) trackSource.setData(trackData);
    else {
      map.addSource("drone-tracks", { type: "geojson", data: trackData });
      map.addLayer({
        id: "drone-tracks",
        type: "line",
        source: "drone-tracks",
        paint: { "line-color": "#1d4ed8", "line-width": 2, "line-opacity": 0.85 },
      });
      map.addLayer({
        id: "drone-track-selected",
        type: "line",
        source: "drone-tracks",
        filter: ["==", ["get", "id"], ""],
        paint: { "line-color": "#f59e0b", "line-width": 4, "line-opacity": 1 },
      });
    }
    const showTracks = map.getZoom() >= 7 || Boolean(selected);
    for (const id of ["drone-clusters", "drone-cluster-count", "drone-points"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
    }
    if (map.getLayer("drone-tracks")) map.setLayoutProperty("drone-tracks", "visibility", showTracks ? "visible" : "none");
    if (map.getLayer("drone-track-selected")) {
      map.setFilter("drone-track-selected", ["==", ["get", "id"], selected ?? ""]);
      map.setLayoutProperty("drone-track-selected", "visibility", selected ? "visible" : "none");
    }
  };

  const syncOhm = (map: Map) => {
    const historic = historicRef.current;
    const layerIds = ["ohm-landuse", "ohm-water", "ohm-transport", "ohm-boundary"];
    if (!historic.ohmOn || worldRef.current !== "earth") {
      for (const id of layerIds) if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource("ohm-overlay")) map.removeSource("ohm-overlay");
      return;
    }
    if (!map.getSource("ohm-overlay")) {
      map.addSource("ohm-overlay", {
        type: "vector",
        tiles: ["https://vtiles.openhistoricalmap.org/maps/ohm/{z}/{x}/{y}.pbf"],
        maxzoom: 14,
        attribution: "OpenHistoricalMap",
      });
    }
    const year = historic.ohmYear;
    const dated: maplibregl.FilterSpecification = [
      "all",
      ["<=", ["to-number", ["coalesce", ["get", "start_decdate"], ["get", "start_date"], 0]], year],
      [">=", ["to-number", ["coalesce", ["get", "end_decdate"], ["get", "end_date"], 9999]], year],
    ];
    const specs: { id: string; sourceLayer: string; color: string; width: number }[] = [
      { id: "ohm-landuse", sourceLayer: "landuse_lines", color: "#f6f0e4", width: 1 },
      { id: "ohm-water", sourceLayer: "water_lines", color: "#dbeafe", width: 1.1 },
      { id: "ohm-transport", sourceLayer: "transport_lines", color: "#fde68a", width: 1.2 },
      { id: "ohm-boundary", sourceLayer: "other_lines", color: "#ffffff", width: 1.3 },
    ];
    for (const spec of specs) {
      if (map.getLayer(spec.id)) {
        map.setFilter(spec.id, dated);
        continue;
      }
      map.addLayer({
        id: spec.id,
        type: "line",
        source: "ohm-overlay",
        "source-layer": spec.sourceLayer,
        filter: dated,
        paint: { "line-color": spec.color, "line-width": spec.width, "line-opacity": 0.85 },
      });
    }
  };

  const syncPass6 = (map: Map) => {
    const vectors = overlayRef.current ?? { type: "FeatureCollection" as const, features: [] };
    const vectorSource = map.getSource("pass6-vectors") as GeoJSONSource | undefined;
    if (vectorSource) vectorSource.setData(vectors);
    else {
      map.addSource("pass6-vectors", { type: "geojson", data: vectors });
      map.addLayer({
        id: "pass6-vector-fill",
        type: "fill",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["!=", ["get", "_layer"], "us-counties"], ["!=", ["get", "_layer"], "us-states"]],
        paint: { "fill-color": "#f6f0e4", "fill-opacity": 0.18, "fill-outline-color": "#1b1712" },
      });
      map.addLayer({
        id: "pass6-vector-line",
        type: "line",
        source: "pass6-vectors",
        filter: ["any", ["==", ["geometry-type"], "LineString"], ["all", ["==", ["geometry-type"], "Polygon"], ["!=", ["get", "_layer"], "us-counties"], ["!=", ["get", "_layer"], "us-states"]]],
        paint: { "line-color": "#f6f0e4", "line-width": 1.4, "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "pass6-state-fill",
        type: "fill",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-states"]],
        paint: { "fill-color": "#f8fafc", "fill-opacity": 0.06 },
      });
      map.addLayer({
        id: "pass6-state-casing",
        type: "line",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-states"]],
        paint: { "line-color": "#1b1712", "line-width": 3.1, "line-opacity": 0.35 },
      });
      map.addLayer({
        id: "pass6-state-line",
        type: "line",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-states"]],
        paint: { "line-color": "#f8fafc", "line-width": 1.75, "line-opacity": 0.85 },
      });
      map.addLayer({
        id: "pass6-state-label",
        type: "symbol",
        source: "pass6-vectors",
        minzoom: 3.5,
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-states"]],
        layout: {
          "text-field": ["coalesce", ["get", "_label"], ["get", "STUSPS"], ["get", "_name"]],
          "text-font": ["Open Sans Bold"],
          "text-size": 12,
          "text-padding": 4,
        },
        paint: {
          "text-color": "#f8fafc",
          "text-halo-color": "rgba(27, 23, 18, 0.8)",
          "text-halo-width": 1.3,
        },
      });
      map.addLayer({
        id: "pass6-county-fill",
        type: "fill",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-counties"]],
        paint: { "fill-color": "#f6f0e4", "fill-opacity": 0.04 },
      });
      map.addLayer({
        id: "pass6-county-halo",
        type: "line",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-counties"]],
        paint: { "line-color": "#1b1712", "line-width": 2.1, "line-opacity": 0.28 },
      });
      map.addLayer({
        id: "pass6-county-line",
        type: "line",
        source: "pass6-vectors",
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-counties"]],
        paint: { "line-color": "#f3e6c4", "line-width": 1, "line-opacity": 0.92 },
      });
      map.addLayer({
        id: "pass6-county-label",
        type: "symbol",
        source: "pass6-vectors",
        minzoom: 7,
        filter: ["all", ["==", ["geometry-type"], "Polygon"], ["==", ["get", "_layer"], "us-counties"]],
        layout: {
          "text-field": ["get", "_name"],
          "text-font": ["Open Sans Regular"],
          "text-size": 11,
          "text-padding": 6,
          "text-max-width": 8,
        },
        paint: {
          "text-color": "#f8f1e3",
          "text-halo-color": "rgba(27, 23, 18, 0.78)",
          "text-halo-width": 1.2,
        },
      });
      map.addLayer({
        id: "pass6-vector-point",
        type: "circle",
        source: "pass6-vectors",
        filter: ["==", ["geometry-type"], "Point"],
        paint: { "circle-radius": 5, "circle-color": "#f0b429", "circle-stroke-width": 1.5, "circle-stroke-color": "#1b1712" },
      });
    }

    if (osmOverlayRef.current) {
      if (!map.getSource("openfreemap")) {
        map.addSource("openfreemap", { type: "vector", url: "https://tiles.openfreemap.org/planet" });
      }
      if (!map.getLayer("pass6-osm-water")) {
        map.addLayer({
          id: "pass6-osm-water",
          type: "fill",
          source: "openfreemap",
          "source-layer": "water",
          paint: { "fill-color": "#3d7ea6", "fill-opacity": 0.35 },
        });
      }
      if (!map.getLayer("pass6-osm-boundary")) {
        map.addLayer({
          id: "pass6-osm-boundary",
          type: "line",
          source: "openfreemap",
          "source-layer": "boundary",
          paint: { "line-color": "#f6f0e4", "line-width": 1.2 },
        });
      }
    } else {
      if (map.getLayer("pass6-osm-water")) map.setLayoutProperty("pass6-osm-water", "visibility", "none");
      if (map.getLayer("pass6-osm-boundary")) map.setLayoutProperty("pass6-osm-boundary", "visibility", "none");
    }
    if (osmOverlayRef.current) {
      if (map.getLayer("pass6-osm-water")) map.setLayoutProperty("pass6-osm-water", "visibility", "visible");
      if (map.getLayer("pass6-osm-boundary")) map.setLayoutProperty("pass6-osm-boundary", "visibility", "visible");
    }

    const regions = studioRegionsRef.current ?? { type: "FeatureCollection" as const, features: [] };
    const paint = studioPaintRef.current;
    const painted = {
      type: "FeatureCollection" as const,
      features: regions.features.map((feature) => {
        const props = (feature.properties ?? {}) as Record<string, unknown>;
        const id = String(props.STUSAB ?? props.GEOID ?? props.ISO_A3 ?? props.ADM0_A3 ?? props._fid ?? "");
        return { ...feature, properties: { ...props, _paint: paint[id] ?? "" } };
      }),
    };
    const regionSource = map.getSource("pass6-studio") as GeoJSONSource | undefined;
    if (regionSource) regionSource.setData(painted);
    else {
      map.addSource("pass6-studio", { type: "geojson", data: painted });
      map.addLayer({
        id: "pass6-studio-fill",
        type: "fill",
        source: "pass6-studio",
        paint: {
          "fill-color": ["case", ["==", ["get", "_paint"], ""], "#ffffff", ["get", "_paint"]],
          "fill-opacity": ["case", ["==", ["get", "_paint"], ""], 0.04, 0.55],
        },
      });
    }

    const pins = studioPinsRef.current;
    const pinData = {
      type: "FeatureCollection" as const,
      features: pins.map((pin) => ({
        type: "Feature" as const,
        properties: { id: pin.id, title: pin.title },
        geometry: { type: "Point" as const, coordinates: [pin.lng, pin.lat] },
      })),
    };
    const pinSource = map.getSource("pass6-life") as GeoJSONSource | undefined;
    if (pinSource) pinSource.setData(pinData);
    else {
      map.addSource("pass6-life", { type: "geojson", data: pinData });
      map.addLayer({
        id: "pass6-life",
        type: "circle",
        source: "pass6-life",
        paint: { "circle-radius": 6, "circle-color": "#8d4328", "circle-stroke-width": 2, "circle-stroke-color": "#f6f0e4" },
      });
    }
    const routeData = {
      type: "FeatureCollection" as const,
      features: studioRouteRef.current && pins.length >= 2
        ? [{ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: pins.map((pin) => [pin.lng, pin.lat]) } }]
        : [],
    };
    const routeSource = map.getSource("pass6-life-route") as GeoJSONSource | undefined;
    if (routeSource) routeSource.setData(routeData);
    else {
      map.addSource("pass6-life-route", { type: "geojson", data: routeData });
      map.addLayer({
        id: "pass6-life-route",
        type: "line",
        source: "pass6-life-route",
        paint: { "line-color": "#f0b429", "line-width": 3 },
      });
    }

    const events = eventPinsRef.current;
    const eventData = {
      type: "FeatureCollection" as const,
      features: events.map((event) => ({
        type: "Feature" as const,
        properties: { id: event.id, title: event.title, color: event.color ?? "#0D9488", active: event.id === selectedEventRef.current ? 1 : 0 },
        geometry: { type: "Point" as const, coordinates: [event.lon, event.lat] },
      })),
    };
    const eventSource = map.getSource("pass6-events") as GeoJSONSource | undefined;
    if (eventSource) eventSource.setData(eventData);
    else {
      map.addSource("pass6-events", { type: "geojson", data: eventData });
      map.addLayer({
        id: "pass6-events",
        type: "circle",
        source: "pass6-events",
        paint: {
          "circle-radius": ["case", ["==", ["get", "active"], 1], 9, 6],
          "circle-color": ["coalesce", ["get", "color"], "#0D9488"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#f6f0e4",
        },
      });
    }
  };

  const syncMme = (map: Map) => {
    const footprints = mmeFootprintsRef.current;
    const overlay = mmeOverlayRef.current;
    if (!footprints) {
      for (const id of ["mme-footprint-fill", "mme-footprint-line", "mme-pins"]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "none");
      }
    } else {
      const source = map.getSource("mme-footprints") as GeoJSONSource | undefined;
      if (source) source.setData(footprints);
      else {
        map.addSource("mme-footprints", { type: "geojson", data: footprints });
        map.addLayer({
          id: "mme-footprint-fill",
          type: "fill",
          source: "mme-footprints",
          filter: ["==", ["get", "kind"], "footprint"],
          paint: { "fill-color": "#0f766e", "fill-opacity": 0.08 },
        });
        map.addLayer({
          id: "mme-footprint-line",
          type: "line",
          source: "mme-footprints",
          filter: ["==", ["get", "kind"], "footprint"],
          paint: { "line-color": "#0f766e", "line-width": 1.5, "line-opacity": 0.9 },
        });
        map.addLayer({
          id: "mme-pins",
          type: "circle",
          source: "mme-footprints",
          filter: ["==", ["get", "kind"], "pin"],
          paint: {
            "circle-radius": 6,
            "circle-color": "#0f766e",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#ffffff",
          },
        });
      }
      for (const id of ["mme-footprint-fill", "mme-footprint-line", "mme-pins"]) {
        if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", "visible");
      }
    }

    const overlayBounds = overlay?.bounds;
    const syncRaster = (sourceId: string, tileUrl: string, minzoom: number, maxzoom: number, opacity: number, visible: boolean) => {
      if (!visible) {
        if (map.getLayer(sourceId)) map.removeLayer(sourceId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
        return;
      }
      const existing = map.getSource(sourceId) as { tiles?: string[] } | undefined;
      if (existing && map.getLayer(sourceId) && existing.tiles?.[0] === tileUrl) {
        map.setPaintProperty(sourceId, "raster-opacity", opacity);
        return;
      }
      if (map.getLayer(sourceId)) map.removeLayer(sourceId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      map.addSource(sourceId, {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        scheme: "tms",
        minzoom,
        maxzoom,
        bounds: overlayBounds,
        attribution: "Maps Made Easy orthomosaic",
      });
      map.addLayer({
        id: sourceId,
        type: "raster",
        source: sourceId,
        paint: { "raster-opacity": opacity },
      });
    };
    if (!overlay) {
      syncRaster("mme-ortho", "", 0, 0, 0, false);
      syncRaster("mme-dem", "", 0, 0, 0, false);
      return;
    }
    syncRaster("mme-ortho", `/api/mme-tile/${overlay.bucket}/${overlay.mapId}/{z}/{x}/{y}.png`, overlay.minzoom, overlay.maxzoom, overlay.opacity, overlay.showRgb);
    syncRaster("mme-dem", `/api/mme-tile/${overlay.demBucket}/${overlay.mapId}/{z}/{x}/{y}.png?layer=dem`, overlay.demMinzoom, overlay.demMaxzoom, overlay.demOpacity, overlay.showDem);
  };

  const syncAtlas = (map: Map) => {
    const pins = atlasPinsRef.current ?? [];
    const buffer = atlasBufferRef.current;
    const pinData: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: pins.map((pin) => ({
        type: "Feature",
        properties: { id: pin.id, kind: pin.kind, title: pin.title, artist: pin.artist, place: pin.place, rank: pin.rank ?? "", genre: pin.genre ?? "" },
        geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
      })),
    };
    const pinSource = map.getSource("atlas-pins") as GeoJSONSource | undefined;
    if (pinSource) pinSource.setData(pinData);
    if (pinSource && map.getLayer("atlas-pins")) {
      map.setPaintProperty("atlas-pins", "circle-color", ["case", ["==", ["get", "kind"], "top10"], "#b45309", ["match", ["get", "genre"], "Rock", "#DC2626", "Country", "#D97706", "Pop", "#DB2777", "R&B", "#7C3AED", "R&B/Soul", "#7C3AED", "Hip-Hop", "#111827", "Jazz", "#2563EB", "Jazz/Blues", "#2563EB", "Folk", "#15803D", "Folk/Americana", "#15803D", "Electro", "#0891B2", "Electronic/Dance", "#0891B2", "Classic", "#78716C", "Classical/Other", "#78716C", "Other", "#0F766E", "Classic/Literary", "#7C3AED", "Sci-Fi/Fantasy", "#0891B2", "Adventure/Western", "#D97706", "Mystery/Thriller", "#1D4ED8", "Historical", "#B45309", "Nonfiction/Memoir", "#15803D", "Young Adult", "#DB2777", "Horror", "#111827", "Action", "#DC2626", "Sci-Fi", "#0891B2", "Drama", "#7C3AED", "Comedy", "#DB2777", "Western", "#D97706", "Thriller", "#1D4ED8", "Animation", "#EA580C", "Adventure", "#0F766E", "#0F766E"]]);
    }
    else if (!pinSource) {
      map.addSource("atlas-pins", { type: "geojson", data: pinData });
      map.addLayer({
        id: "atlas-pins",
        type: "circle",
        source: "atlas-pins",
        paint: {
          "circle-radius": ["case", ["==", ["get", "kind"], "top10"], 9, ["==", ["get", "kind"], "birthplace"], 8, 6],
          "circle-color": ["case", ["==", ["get", "kind"], "top10"], "#b45309", ["match", ["get", "genre"], "Rock", "#DC2626", "Country", "#D97706", "Pop", "#DB2777", "R&B", "#7C3AED", "R&B/Soul", "#7C3AED", "Hip-Hop", "#111827", "Jazz", "#2563EB", "Jazz/Blues", "#2563EB", "Folk", "#15803D", "Folk/Americana", "#15803D", "Electro", "#0891B2", "Electronic/Dance", "#0891B2", "Classic", "#78716C", "Classical/Other", "#78716C", "Other", "#0F766E", "Classic/Literary", "#7C3AED", "Sci-Fi/Fantasy", "#0891B2", "Adventure/Western", "#D97706", "Mystery/Thriller", "#1D4ED8", "Historical", "#B45309", "Nonfiction/Memoir", "#15803D", "Young Adult", "#DB2777", "Horror", "#111827", "Action", "#DC2626", "Sci-Fi", "#0891B2", "Drama", "#7C3AED", "Comedy", "#DB2777", "Western", "#D97706", "Thriller", "#1D4ED8", "Animation", "#EA580C", "Adventure", "#0F766E", "#0F766E"]],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: "atlas-labels",
        type: "symbol",
        source: "atlas-pins",
        filter: ["==", ["get", "kind"], "top10"],
        layout: { "text-field": ["to-string", ["get", "rank"]], "text-size": 11, "text-font": ["Open Sans Bold"] },
        paint: { "text-color": "#ffffff" },
      });
    }
    const bufferData: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: buffer ? [bufferPolygon(buffer.lat, buffer.lng, buffer.miles)] : [],
    };
    const bufferSource = map.getSource("atlas-buffer") as GeoJSONSource | undefined;
    if (bufferSource) bufferSource.setData(bufferData);
    else {
      map.addSource("atlas-buffer", { type: "geojson", data: bufferData });
      map.addLayer({
        id: "atlas-buffer-fill",
        type: "fill",
        source: "atlas-buffer",
        paint: { "fill-color": "#7C3AED", "fill-opacity": 0.12 },
      });
      map.addLayer({
        id: "atlas-buffer-line",
        type: "line",
        source: "atlas-buffer",
        paint: { "line-color": "#5b21b6", "line-width": 2 },
      });
    }
    if (map.getLayer("atlas-pins")) map.moveLayer("atlas-pins");
    if (map.getLayer("atlas-labels")) map.moveLayer("atlas-labels");
  };

  const syncAll = (map: Map) => {
    try {
      syncNlcd(map);
      syncCones(map);
      syncPins(map);
      syncMarkers(map);
      syncMeasure(map);
      syncRoutes(map);
      syncBuildings(map);
      syncPlaces(map);
      syncStoryStops(map);
      syncSupply(map);
      syncHistoric(map);
      syncLidar(map);
      syncPass6(map);
      syncOhm(map);
      syncDrones(map);
      syncMme(map);
      syncAtlas(map);
      syncCones(map);
    } catch {
      map.once("idle", () => syncAll(map));
    }
  };

  const syncStoryStops = (map: Map) => {
    const data = {
      type: "FeatureCollection" as const,
      features: storyStopsRef.current.map((place, index) => ({
        type: "Feature" as const,
        properties: {
          name: place.name,
          index,
          confidence: place.confidence ?? "medium",
        },
        geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
      })),
    };
    const source = map.getSource("story-stops") as GeoJSONSource | undefined;
    if (source) source.setData(data);
    else {
      map.addSource("story-stops", { type: "geojson", data });
      map.addLayer({
        id: "story-stops",
        type: "circle",
        source: "story-stops",
        paint: {
          "circle-radius": 6,
          "circle-color": ["match", ["get", "confidence"], "needs-check", "#b7791f", "high", "#0f7a4d", "#1d5f9a"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#f6f0e4",
        },
      });
      map.on("click", "story-stops", (event) => {
        const feature = event.features?.[0];
        const index = Number(feature?.properties?.index);
        const place = storyStopsRef.current[index];
        if (place) onPlaceSelectRef.current?.(place);
      });
    }
  };

  const syncSupply = (map: Map) => {
    const data = supplyArcs(supplyRef.current);
    const source = map.getSource("supply-arcs") as GeoJSONSource | undefined;
    if (source) source.setData(data);
    else {
      map.addSource("supply-arcs", { type: "geojson", data });
      map.addLayer({
        id: "supply-arcs",
        type: "line",
        source: "supply-arcs",
        paint: {
          "line-color": "#f6f0e4",
          "line-width": 2.2,
          "line-opacity": 0.9,
          "line-dasharray": [1.2, 1.4],
        },
      });
    }
    map.setLayoutProperty("supply-arcs", "visibility", supplyRef.current ? "visible" : "none");
  };

  const syncHistoric = (map: Map) => {
    const historic = historicRef.current;
    const tile = htmcTileUrl(historic.htmcYear);
    const existing = map.getSource("htmc") as maplibregl.RasterTileSource | undefined;
    if (!existing) {
      map.addSource("htmc", { type: "raster", tiles: [tile], tileSize: 256, maxzoom: 16, attribution: "USGS Historical Topographic Map Collection" });
      map.addLayer({ id: "htmc", type: "raster", source: "htmc", paint: { "raster-opacity": historic.htmcOpacity } });
    } else if (existing.tiles?.[0] !== tile) {
      existing.setTiles([tile]);
    }
    if (map.getLayer("htmc")) {
      map.setLayoutProperty("htmc", "visibility", historic.htmcOn ? "visible" : "none");
      map.setPaintProperty("htmc", "raster-opacity", historic.htmcOpacity);
    }
  };

  const syncLidar = (map: Map) => {
    const historic = historicRef.current;
    const tile = lidarTileUrl(historic.lidarFunction);
    const existing = map.getSource("lidar-3dep") as maplibregl.RasterTileSource | undefined;
    if (!existing) {
      map.addSource("lidar-3dep", {
        type: "raster",
        tiles: [tile],
        tileSize: 256,
        maxzoom: 16,
        attribution: "USGS National Map 3DEP Bare-Earth LiDAR",
      });
      map.addLayer({ id: "lidar-3dep", type: "raster", source: "lidar-3dep", paint: { "raster-opacity": historic.lidarOpacity } });
    } else if (existing.tiles?.[0] !== tile) {
      existing.setTiles([tile]);
    }
    if (map.getLayer("lidar-3dep")) {
      // Keep the source in use during swipe so MapLibre still attributes USGS 3DEP.
      // Opacity 0 hides the base overlay; the clipped compare map draws LiDAR on the right.
      map.setLayoutProperty("lidar-3dep", "visibility", historic.lidarOn ? "visible" : "none");
      map.setPaintProperty("lidar-3dep", "raster-opacity", historic.lidarOn && !historic.lidarSwipe ? historic.lidarOpacity : 0);
    }
    const before = ["pass6-vector-fill", "pass6-state-fill", "pass6-county-fill", "pass6-vector-line", "archive-clusters", "archive-unclustered", "archive-pin-labels"].find((id) => map.getLayer(id));
    for (const id of ["htmc", "lidar-3dep", "nlcd"]) {
      if (before && map.getLayer(id)) map.moveLayer(id, before);
    }
  };

  useEffect(() => {
    if (!root.current || mapRef.current) return;
    ensureWorldProtocol();
    const map = new maplibregl.Map({
      container: root.current,
      style: world === "earth" ? styleFor(basemap, ortho) : styleForWorld(world, skySurvey, marsShade),
      center: initialCenter ?? [10, 24],
      zoom: initialZoom ?? 1.6,
      maxZoom: 20,
      attributionControl: { compact: true, customAttribution: "LTK GIS Consulting" },
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    mapStyleKey.current = `${world}|${skySurvey}|${marsShade ? "mola" : "color"}|${basemap}|${ortho}`;
    const keepProjection = () => {
      applyWorldProjection(map, worldRef.current !== "earth", globeRef.current, terrainRef.current);
    };
    map.on("style.load", keepProjection);
    map.on("load", keepProjection);
    map.on("idle", keepProjection);
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showCompass: false }), "bottom-right");
    map.getContainer().querySelector(".maplibregl-ctrl-zoom-in")?.setAttribute("title", "Zoom in");
    map.getContainer().querySelector(".maplibregl-ctrl-zoom-out")?.setAttribute("title", "Zoom out");
    const attrib = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
    attrib?.setAttribute("title", "Map data & tile credits — click to view");
    attrib?.querySelector("summary")?.setAttribute("title", "Map data & tile credits — click to view");
    attrib?.querySelector("summary")?.setAttribute("aria-label", "Map data & tile credits — click to view");
    const collapseAttrib = () => attrib?.classList.remove("maplibregl-compact-show");
    collapseAttrib();
    map.once("idle", collapseAttrib);
    const buildingPopup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8, className: "building-popup" });
    const buildingHtml = (props: Record<string, unknown>) => {
      const name = props.name ? String(props.name) : "Building";
      const height = props.render_height ?? props.height;
      const type = props.type ?? props.class ?? props.building;
      const rows = [
        ["Name", name],
        ["Height", height !== undefined && height !== null ? `${height} m` : ""],
        ["Type", type ? String(type) : ""],
        ["Levels", props.render_levels ?? props.levels ? String(props.render_levels ?? props.levels) : ""],
      ].filter((row) => row[1]);
      const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
      return `<strong>${escape(name)}</strong>${rows.map((row) => `<div>${escape(row[0])}: ${escape(String(row[1]))}</div>`).join("")}`;
    };
    const showBuilding = (event: maplibregl.MapMouseEvent) => {
      if (!buildingsRef.current || !map.getLayer("buildings-3d")) return false;
      const hits = map.queryRenderedFeatures(event.point, { layers: ["buildings-3d"] });
      const hit = hits[0];
      if (!hit) {
        buildingPopup.remove();
        return false;
      }
      buildingPopup.setLngLat(event.lngLat).setHTML(buildingHtml((hit.properties ?? {}) as Record<string, unknown>)).addTo(map);
      return true;
    };
    map.on("mousemove", (event) => {
      if (measuringRef.current || placingRef.current || drawingRouteRef.current) return;
      showBuilding(event);
    });
    map.on("click", (event) => {
      if (measuringRef.current) {
        onMeasureRef.current(event.lngLat.lat, event.lngLat.lng);
        return;
      }
      if (placingRef.current) {
        onPlaceRef.current(event.lngLat.lat, event.lngLat.lng);
        return;
      }
      if (atlasPickRef.current) {
        onAtlasPickRef.current?.(event.lngLat.lat, event.lngLat.lng);
        return;
      }
      if (map.getLayer("atlas-pins")) {
        const atlasLayers = ["atlas-pins", "atlas-labels"].filter((layer) => map.getLayer(layer));
        const atlasHits = map.queryRenderedFeatures(
          [
            [event.point.x - 10, event.point.y - 10],
            [event.point.x + 10, event.point.y + 10],
          ],
          { layers: atlasLayers },
        );
        const atlasId = atlasHits[0]?.properties?.id;
        if (typeof atlasId === "string") {
          onAtlasSelectRef.current?.(atlasId);
          return;
        }
      }
      if (drawingRouteRef.current) {
        onRoutePointRef.current(event.lngLat.lng, event.lngLat.lat);
        return;
      }
      if (map.getLayer("pass6-events")) {
        const eventHits = map.queryRenderedFeatures(event.point, { layers: ["pass6-events"] });
        const eventId = eventHits[0]?.properties?.id;
        if (typeof eventId === "string") {
          onEventSelectRef.current?.(eventId);
          return;
        }
      }
      if (map.getLayer("pass6-studio-fill") && onStudioRegionRef.current) {
        const regionHits = map.queryRenderedFeatures(event.point, { layers: ["pass6-studio-fill"] });
        const props = (regionHits[0]?.properties ?? {}) as Record<string, unknown>;
        const regionId = String(props.STUSAB ?? props.GEOID ?? props.ISO_A3 ?? props.ADM0_A3 ?? props._fid ?? "");
        if (regionId) {
          onStudioRegionRef.current(regionId);
          return;
        }
      }
      const mmeLayers = ["mme-pins", "mme-footprint-fill"].filter((id) => map.getLayer(id));
      if (mmeLayers.length && mmeFootprintsRef.current) {
        const mmeHits = map.queryRenderedFeatures(event.point, { layers: mmeLayers });
        const mmeId = mmeHits[0]?.properties?.id;
        if (typeof mmeId === "string") {
          onMmeSelectRef.current?.(mmeId);
          return;
        }
      }
      const droneLayers = ["drone-clusters", "drone-cluster-count", "drone-points", "drone-tracks", "drone-track-selected"].filter((id) => map.getLayer(id));
      if (droneLayers.length && dronePointsRef.current) {
        const droneHits = map.queryRenderedFeatures(event.point, { layers: droneLayers });
        const droneHit = droneHits[0];
        if (droneHit?.properties && "point_count" in droneHit.properties && droneHit.geometry.type === "Point") {
          const clusterId = Number(droneHit.properties.cluster_id);
          const source = map.getSource("drone-points") as GeoJSONSource;
          const coordinates = droneHit.geometry.coordinates as [number, number];
          void source.getClusterExpansionZoom(clusterId).then((zoom) => {
            map.easeTo({ center: coordinates, zoom });
          });
          return;
        }
        const flightId = droneHit?.properties?.id;
        if (typeof flightId === "string") {
          onDroneSelectRef.current?.(flightId);
          return;
        }
      }
      const vectorLayers = ["pass6-vector-fill", "pass6-state-fill", "pass6-county-fill", "pass6-vector-line", "pass6-state-line", "pass6-county-line", "pass6-vector-point"].filter((id) => map.getLayer(id));
      if (vectorLayers.length) {
        const vectorHits = map.queryRenderedFeatures(event.point, { layers: vectorLayers });
        const hit = vectorHits[0];
        if (hit) {
          const props = (hit.properties ?? {}) as Record<string, unknown>;
          onOverlayClickRef.current?.({
            name: String(props._name ?? props.NAME ?? props.name ?? "Feature"),
            layer: String(props._layer ?? "vector"),
            lng: event.lngLat.lng,
            lat: event.lngLat.lat,
            props,
          });
          return;
        }
      }
      if (map.getLayer("story-places")) {
        const placeHits = map.queryRenderedFeatures(event.point, { layers: ["story-places"] });
        const place = placeHits[0];
        if (place?.geometry.type === "Point") {
          const [lng, lat] = place.geometry.coordinates;
          onPlaceSelectRef.current?.({
            name: String(place.properties?.name ?? "Place"),
            lat,
            lng,
            snippet: String(place.properties?.snippet ?? ""),
          });
          return;
        }
      }
      const clusterLayers = ["archive-clusters", "archive-cluster-count"].filter((id) => map.getLayer(id));
      const clusterHits = clusterLayers.length
        ? map.queryRenderedFeatures(event.point, { layers: clusterLayers })
        : [];
      const cluster = clusterHits[0];
      if (cluster && cluster.properties && cluster.geometry.type === "Point") {
        const clusterId = Number(cluster.properties.cluster_id);
        const source = map.getSource("archive-pins") as GeoJSONSource;
        const coordinates = cluster.geometry.coordinates as [number, number];
        const point = map.project(coordinates);
        void Promise.all([
          source.getClusterExpansionZoom(clusterId),
          source.getClusterLeaves(clusterId, 200, 0),
        ]).then(([expansionZoom, leaves]) => {
          const listed = leaves.flatMap((leaf) => {
            const id = leaf.properties?.id;
            if (typeof id !== "string" || leaf.geometry.type !== "Point") return [];
            const [lon, lat] = leaf.geometry.coordinates;
            return [{
              id,
              title: String(leaf.properties?.title ?? id),
              year: String(leaf.properties?.year ?? "n.d."),
              lon,
              lat,
            }];
          });
          setClusterPopover({
            x: point.x,
            y: point.y,
            clusterId,
            expansionZoom,
            center: coordinates,
            items: listed,
          });
        });
        return;
      }
      setClusterPopover(null);
      if (map.getZoom() <= CLUSTER_MAX_ZOOM && clusterRef.current && map.getLayer("archive-unclustered")) {
        const pinHits = map.queryRenderedFeatures(event.point, { layers: ["archive-unclustered"] });
        const id = pinHits[0]?.properties?.id;
        if (typeof id === "string") {
          onSelectRef.current(id);
          return;
        }
      }
      const nearest = nearestArchivePin(map, event.point, itemsRef.current);
      if (nearest) {
        onSelectRef.current(nearest);
        return;
      }
      showBuilding(event);
    });
    const reportView = () => {
      setBearing(map.getBearing());
      onZoomRef.current(map.getZoom());
      setMapZoom(map.getZoom());
      const bounds = map.getBounds();
      onBoundsRef.current({
        west: bounds.getWest(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        north: bounds.getNorth(),
      });
      const center = map.getCenter();
      onViewRef.current?.({
        lat: center.lat,
        lng: center.lng,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      });
      syncMarkers(map);
      try {
        syncCones(map);
        syncPins(map);
        syncNlcd(map);
        syncRoutes(map);
      } catch {
        // style reload can race the first zoom event
      }
    };
    const updateScale = () => {
      const y = map.getContainer().clientHeight / 2;
      const meters = map.unproject([40, y]).distanceTo(map.unproject([260, y]));
      const feet = meters * 3.28084;
      const nice = (value: number) => {
        const pow = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
        const n = value / pow;
        const step = n >= 5 ? 5 : n >= 2 ? 2 : 1;
        return step * pow;
      };
      if (feet >= 5280) {
        const miles = feet / 5280;
        const chosen = nice(miles);
        const width = Math.max(112, Math.round((chosen / miles) * 220));
        setMapScale({ width, start: "0", mid: `${chosen / 2} mi`, end: `${chosen} mi` });
      } else {
        const chosen = nice(feet);
        const width = Math.max(112, Math.round((chosen / Math.max(feet, 1)) * 220));
        setMapScale({ width, start: "0", mid: `${Math.round(chosen / 2)} ft`, end: `${Math.round(chosen)} ft` });
      }
    };
    updateScale();
    map.on("move", updateScale);
    map.on("moveend", reportView);
    map.on("zoomend", reportView);
    map.on("mousemove", (event) => {
      const nearest = nearestArchivePin(map, event.point, itemsRef.current);
      map.getCanvas().style.cursor = nearest ? "pointer" : "";
      if (!map.getLayer("archive-unclustered")) return;
      const hits = map.queryRenderedFeatures(event.point, { layers: ["archive-unclustered"] });
      const id = hits[0]?.properties?.id;
      const next = typeof id === "string" ? id : null;
      if (hoverIdRef.current === next) return;
      hoverIdRef.current = next;
      try {
        syncRoutes(map);
      } catch {
        map.once("idle", () => syncRoutes(map));
      }
    });
    map.on("movestart", () => setClusterPopover(null));
    map.on("rotate", () => setBearing(map.getBearing()));
    map.on("pitch", () => {
      setPitch(map.getPitch());
      try {
        syncCones(map);
      } catch {
        // style reload can race pitch changes
      }
    });
    map.on("load", () => {
      map.resize();
      reportView();
      setPitch(map.getPitch());
      syncAll(map);
      if (worldRef.current === "earth") applyTerrain(map, terrainRef.current);
      applyWorldProjection(map, worldRef.current !== "earth", globeRef.current, terrainRef.current);
    });
    requestAnimationFrame(() => map.resize());
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(root.current);
    mapRef.current = map;
    return () => {
      observer.disconnect();
      markers.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
      mapStyleKey.current = "";
    };
    // initial mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const nextStyle = world === "earth" ? styleFor(basemap, ortho) : styleForWorld(world, skySurvey, marsShade);
    const styleKey = `${world}|${skySurvey}|${marsShade ? "mola" : "color"}|${basemap}|${ortho}`;
    if (mapStyleKey.current !== styleKey) {
      map.setStyle(nextStyle);
      mapStyleKey.current = styleKey;
    }
    const restore = () => {
      syncAll(map);
      if (world === "earth") {
        applyTerrain(map, terrainRef.current);
        syncBuildings(map);
      }
      setBearing(map.getBearing());
      setPitch(map.getPitch());
      const nextFocus = focusRef.current;
      if (nextFocus?.center && nextFocus.zoom) {
        map.jumpTo({
          center: nextFocus.center,
          zoom: nextFocus.zoom,
          pitch: nextFocus.pitch ?? 0,
          bearing: nextFocus.bearing ?? 0,
        });
      }
      applyWorldProjection(map, worldRef.current !== "earth", globeRef.current, terrainRef.current);
      try { syncOhm(map); } catch { /* style may still be settling */ }
    };
    whenMapReady(map, restore);
    map.once("idle", restore);
  }, [basemap, ortho, world, skySurvey, marsShade]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      applyWorldProjection(map, worldRef.current !== "earth", globeRef.current, terrainRef.current);
    };
    whenMapReady(map, apply);
    map.on("style.load", apply);
    const timers = [200, 800, 1800, 3200, 5000, 8000, 12000].map((delay) => window.setTimeout(apply, delay));
    return () => {
      map.off("style.load", apply);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [globe, terrain, basemap, world]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try {
        syncBuildings(map);
        if (buildings && map.getPitch() < 15) map.easeTo({ pitch: 55, duration: 800 });
        if (!buildings && !terrainRef.current && map.getPitch() > 1) map.jumpTo({ pitch: 0 });
      } catch {
        map.once("idle", apply);
      }
    };
    apply();
    map.once("idle", apply);
  }, [buildings, basemap, ortho]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try {
        applyTerrain(map, terrain, worldRef.current !== "earth");
        if (worldRef.current !== "earth") return;
        if (terrain && map.getPitch() < 5) map.easeTo({ pitch: 55, duration: 900 });
        if (!terrain && !buildingsRef.current && map.getPitch() > 1) map.easeTo({ pitch: 0, duration: 700 });
      } catch {
        map.once("idle", apply);
      }
    };
    apply();
    map.once("idle", apply);
  }, [terrain]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => syncAll(map);
    apply();
    whenMapReady(map, apply);
  }, [items, clusterPins, nlcdEnabled, nlcdYear, nlcdOpacity, nlcdSwipe, nlcdYearLeft, basemap, selectedId, routePlayback, drawingRoute, routeDraft, buildings, landmarkLabels, relatedPlaces, storyStops, supplyChain, htmcOn, htmcYear, htmcOpacity, ohmOn, ohmYear, iiifUrl, iiifOpacity, lidarOn, lidarFunction, lidarOpacity, lidarSwipe, ortho, dronePoints, droneTracks, droneSelectedId, mmeFootprints, mmeOverlay, atlasPins, atlasBuffer]);

  useEffect(() => {
    const map = mapRef.current;
    const host = root.current;
    if (!map || !host) return;
    const active = nlcdSwipe && nlcdEnabled && map.getZoom() <= NLCD_MAX_ZOOM;
    const removeCompare = () => {
      compareMapRef.current?.remove();
      compareMapRef.current = null;
      compareHostRef.current?.remove();
      compareHostRef.current = null;
    };
    if (!active) {
      removeCompare();
      return;
    }
    if (!compareHostRef.current) {
      const node = document.createElement("div");
      node.className = "nlcd-compare-map";
      host.appendChild(node);
      compareHostRef.current = node;
    }
    compareHostRef.current.style.clipPath = `inset(0 ${(1 - swipeRatio) * 100}% 0 0)`;
    const syncCompare = () => {
      const compare = compareMapRef.current;
      if (!compare) return;
      compare.jumpTo({
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      });
    };
    if (!compareMapRef.current) {
      const compare = new maplibregl.Map({
        container: compareHostRef.current,
        style: {
          version: 8,
          sources: {
            "nlcd-left": {
              type: "raster",
              tiles: [nlcdTileUrl(nlcdYearLeft)],
              tileSize: 256,
            },
          },
          layers: [
            {
              id: "nlcd-left-bg",
              type: "background",
              paint: { "background-color": "#000000", "background-opacity": 0 },
            },
            {
              id: "nlcd-left",
              type: "raster",
              source: "nlcd-left",
              paint: { "raster-opacity": nlcdOpacity },
            },
          ],
        },
        canvasContextAttributes: { alpha: true },
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
        interactive: false,
        attributionControl: false,
      });
      compareMapRef.current = compare;
      const fit = () => {
        compare.resize();
        syncCompare();
        syncCones(compare);
      };
      compare.on("load", fit);
      requestAnimationFrame(fit);
    } else {
      const compare = compareMapRef.current;
      const source = compare.getSource("nlcd-left") as { setTiles?: (tiles: string[]) => void } | undefined;
      source?.setTiles?.([nlcdTileUrl(nlcdYearLeft)]);
      if (compare.getLayer("nlcd-left")) compare.setPaintProperty("nlcd-left", "raster-opacity", nlcdOpacity);
      compare.resize();
      syncCompare();
      try {
        syncCones(compare);
      } catch {
        compare.once("idle", () => syncCones(compare));
      }
    }
    map.on("move", syncCompare);
    return () => {
      map.off("move", syncCompare);
    };
  }, [nlcdSwipe, nlcdEnabled, nlcdYearLeft, nlcdOpacity, swipeRatio, basemap, items, clusterPins, mapZoom]);

  useEffect(() => {
    return () => {
      compareMapRef.current?.remove();
      compareMapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try { syncPass6(map); syncOhm(map); } catch { map.once("idle", () => { syncPass6(map); syncOhm(map); }); }
      try { syncRoutes(map); } catch { map.once("idle", () => syncRoutes(map)); }
    };
    whenMapReady(map, apply);
  }, [overlayData, osmOverlay, eventPins, selectedEventId, studioRegions, studioPaint, studioPins, studioRoute, showRouteLines, basemap, ohmOn]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => syncLocal(map, localGeojson);
    whenMapReady(map, apply);
  }, [localGeojson, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try {
        syncMeasure(map);
      } catch {
        map.once("idle", () => syncMeasure(map));
      }
    };
    apply();
    whenMapReady(map, apply);
  }, [measuring, measureMode, measurePoints, placing, drawingRoute, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const fly = () => {
      if (focus.center && focus.zoom) {
        map.flyTo({
          center: focus.center,
          zoom: focus.zoom,
          pitch: focus.pitch ?? map.getPitch(),
          bearing: focus.bearing ?? map.getBearing(),
          padding: focus.padding ?? 0,
          duration: 1400,
          essential: true,
        });
        return;
      }
      if (!focus.bounds) return;
      map.fitBounds(focus.bounds, {
        padding: focus.padding ?? { top: 170, bottom: 190, left: 48, right: 48 },
        maxZoom: focus.maxZoom ?? 18,
        duration: 1400,
      });
    };
    fly();
    whenMapReady(map, fly);
  }, [focus]);

  useEffect(() => {
    if (!supplyChain) return;
    let step = 0;
    const timer = window.setInterval(() => {
      const map = mapRef.current;
      if (!map?.getLayer("supply-arcs")) return;
      step = (step + 1) % 8;
      map.setPaintProperty("supply-arcs", "line-dasharray", [1.2, 1.4, step * 0.15]);
    }, 180);
    return () => window.clearInterval(timer);
  }, [supplyChain]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try { syncOhm(map); } catch { /* wait for style */ }
    };
    apply();
    map.once("idle", apply);
  }, [ohmOn, ohmYear]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    const apply = async () => {
      if (warpedRef.current && map.getLayer(warpedRef.current.id)) {
        map.removeLayer(warpedRef.current.id);
        warpedRef.current = null;
      }
      if (!iiifUrl) return;
      const layer = new WarpedMapLayer();
      warpedRef.current = layer;
      map.addLayer(layer as unknown as maplibregl.CustomLayerInterface);
      try {
        await layer.addGeoreferenceAnnotationByUrl(iiifUrl, { opacity: iiifOpacity });
      } catch {
        if (map.getLayer(layer.id)) map.removeLayer(layer.id);
        warpedRef.current = null;
      }
    };
    const start = () => { void apply(); };
    if (map.isStyleLoaded()) start();
    else map.once("idle", start);
    return () => { cancelled = true; };
  }, [iiifUrl, iiifOpacity, basemap, ohmOn, world]);

  useEffect(() => {
    const map = mapRef.current;
    const host = root.current;
    if (!map || !host) return;
    const active = lidarOn && lidarSwipe && world === "earth" && !chromeHidden;
    const remove = () => {
      lidarCompareRef.current?.remove();
      lidarCompareRef.current = null;
      lidarHostRef.current?.remove();
      lidarHostRef.current = null;
      lidarCompareTileRef.current = "";
    };
    if (!active) {
      remove();
      return;
    }
    if (!lidarHostRef.current) {
      const node = document.createElement("div");
      node.className = "nlcd-compare-map lidar-compare-map";
      host.appendChild(node);
      lidarHostRef.current = node;
    }
    lidarHostRef.current.style.clipPath = `inset(0 0 0 ${lidarSwipeRatio * 100}%)`;
    const tile = lidarTileUrl(lidarFunction);
    const sync = () => {
      const compare = lidarCompareRef.current;
      if (!compare) return;
      compare.jumpTo({
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      });
    };
    if (!lidarCompareRef.current) {
      const compare = new maplibregl.Map({
        container: lidarHostRef.current,
        style: {
          version: 8,
          sources: { lidar: { type: "raster", tiles: [tile], tileSize: 256, maxzoom: 16, attribution: "USGS National Map 3DEP Bare-Earth LiDAR" } },
          layers: [
            { id: "lidar-bg", type: "background", paint: { "background-color": "#000000", "background-opacity": 0 } },
            { id: "lidar", type: "raster", source: "lidar", paint: { "raster-opacity": lidarOpacity } },
          ],
        },
        canvasContextAttributes: { alpha: true },
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
        interactive: false,
        attributionControl: false,
      });
      lidarCompareRef.current = compare;
      lidarCompareTileRef.current = tile;
      const fit = () => {
        compare.resize();
        sync();
      };
      compare.on("load", fit);
      requestAnimationFrame(fit);
    } else {
      const compare = lidarCompareRef.current;
      const source = compare.getSource("lidar") as { setTiles?: (tiles: string[]) => void } | undefined;
      if (lidarCompareTileRef.current !== tile) {
        source?.setTiles?.([tile]);
        lidarCompareTileRef.current = tile;
      }
      if (compare.getLayer("lidar")) compare.setPaintProperty("lidar", "raster-opacity", lidarOpacity);
      compare.resize();
      sync();
    }
    const onResize = () => lidarCompareRef.current?.resize();
    map.on("move", sync);
    window.addEventListener("resize", onResize);
    return () => {
      map.off("move", sync);
      window.removeEventListener("resize", onResize);
    };
  }, [lidarOn, lidarSwipe, lidarFunction, lidarOpacity, world, chromeHidden, basemap]);

  useEffect(() => {
    if (lidarHostRef.current) {
      lidarHostRef.current.style.clipPath = `inset(0 0 0 ${lidarSwipeRatio * 100}%)`;
    }
  }, [lidarSwipeRatio, lidarOn, lidarSwipe]);

  useEffect(() => () => {
    lidarCompareRef.current?.remove();
    lidarCompareRef.current = null;
  }, []);

  const swipeVisible = nlcdSwipe && nlcdEnabled && mapZoom <= NLCD_MAX_ZOOM;
  const lidarSwipeVisible = lidarOn && lidarSwipe && world === "earth" && !chromeHidden;

  const moveSwipe = (clientX: number) => {
    const box = root.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return;
    const ratio = Math.min(0.96, Math.max(0.04, (clientX - box.left) / box.width));
    setSwipeRatio(ratio);
    onNlcdSwipe(ratio);
  };

  return (
    <>
      <div ref={root} className="map-root" />
      {mapScale.end && !chromeHidden && (
        <div className="carto-scale" title="Map scale" aria-label={`Map scale, ${mapScale.end}`}>
          <div className="carto-scale-bar" style={{ width: mapScale.width }}>
            <i /><i /><i /><i />
            <b className="major" style={{ left: "0%" }} />
            <b className="minor" style={{ left: "25%" }} />
            <b className="major" style={{ left: "50%" }} />
            <b className="minor" style={{ left: "75%" }} />
            <b className="major" style={{ left: "100%" }} />
          </div>
          <div className="carto-scale-labels" style={{ width: mapScale.width }}>
            <span className="start">{mapScale.start}</span>
            <span className="mid">{mapScale.mid}</span>
            <span className="end">{mapScale.end}</span>
          </div>
        </div>
      )}
      {world === "saturn" && <div className="saturn-rings" aria-hidden="true" />}
      {lidarSwipeVisible && (
        <div
          className="nlcd-swipe lidar-swipe"
          style={{ left: `${lidarSwipeRatio * 100}%` }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            const box = root.current?.getBoundingClientRect();
            if (!box || box.width <= 0) return;
            setLidarSwipeRatio(Math.min(0.96, Math.max(0.04, (event.clientX - box.left) / box.width)));
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const box = root.current?.getBoundingClientRect();
            if (!box || box.width <= 0) return;
            setLidarSwipeRatio(Math.min(0.96, Math.max(0.04, (event.clientX - box.left) / box.width)));
          }}
        >
          <span className="nlcd-swipe-year nlcd-swipe-left">Aerial</span>
          <span className="nlcd-swipe-handle" aria-hidden="true" />
          <span className="nlcd-swipe-year nlcd-swipe-right">LiDAR</span>
        </div>
      )}
      {swipeVisible && (
        <div
          className="nlcd-swipe"
          style={{ left: `${swipeRatio * 100}%` }}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            moveSwipe(event.clientX);
          }}
          onPointerMove={(event) => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            moveSwipe(event.clientX);
          }}
        >
          <span className="nlcd-swipe-year nlcd-swipe-left">{nlcdYearLeft}</span>
          <span className="nlcd-swipe-handle" aria-hidden="true" />
          <span className="nlcd-swipe-year nlcd-swipe-right">{nlcdYear}</span>
        </div>
      )}
      {clusterPopover && (
        <div
          className="cluster-popover"
          style={{
            left: Math.min(Math.max(clusterPopover.x, 12), (root.current?.clientWidth ?? 320) - 12),
            top: Math.min(Math.max(clusterPopover.y, 72), (root.current?.clientHeight ?? 320) - 12),
          }}
        >
          <button
            type="button"
            className="primary"
            onClick={() => {
              const map = mapRef.current;
              if (!map) return;
              map.easeTo({
                center: clusterPopover.center,
                zoom: Math.max(clusterPopover.expansionZoom, map.getZoom() + 1, CLUSTER_MAX_ZOOM + 1.5),
                duration: 700,
              });
              setClusterPopover(null);
            }}
          >
            Zoom in to expand
          </button>
          <ul>
            {clusterPopover.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    const map = mapRef.current;
                    onSelectRef.current(item.id);
                    map?.flyTo({ center: [item.lon, item.lat], zoom: 15.5, duration: 900 });
                    setClusterPopover(null);
                  }}
                >
                  <strong>{item.title}</strong>
                  <span>{item.year}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!chromeHidden && (
        <button
          type="button"
          className="north-arrow"
          aria-label="Reset map bearing to north"
          title="Reset to north"
          onClick={() => mapRef.current?.easeTo({ bearing: 0, duration: 400 })}
        >
          <span
            className="north-arrow-dial"
            style={{ transform: `rotateX(${Math.min(pitch, 60)}deg) rotate(${-bearing}deg)` }}
          >
            <svg className="compass-rose" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" fill="#f6efe0" stroke="#6b4f2a" strokeWidth="1.4" />
              <circle cx="50" cy="50" r="41.5" fill="none" stroke="#8d6a3a" strokeWidth="0.6" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="#c4a46a" strokeWidth="0.5" />
              {Array.from({ length: 36 }, (_, index) => {
                const angle = (index * 10 * Math.PI) / 180;
                const outer = 45.2;
                const inner = index % 9 === 0 ? 40.2 : 42.4;
                const round = (value: number) => Math.round(value * 1000) / 1000;
                return (
                  <line
                    key={index}
                    x1={round(50 + Math.sin(angle) * inner)}
                    y1={round(50 - Math.cos(angle) * inner)}
                    x2={round(50 + Math.sin(angle) * outer)}
                    y2={round(50 - Math.cos(angle) * outer)}
                    stroke="#6b4f2a"
                    strokeWidth={index % 9 === 0 ? 1.1 : 0.5}
                  />
                );
              })}
              <polygon points="50,8 54.2,38 50,50 45.8,38" fill="#7a1f1f" />
              <polygon points="50,8 54.2,38 50,50" fill="#a33b32" />
              <polygon points="50,92 45.8,62 50,50 54.2,62" fill="#3f3428" />
              <polygon points="50,92 45.8,62 50,50" fill="#6d5a45" />
              <polygon points="92,50 62,45.8 50,50 62,54.2" fill="#5c4a32" />
              <polygon points="92,50 62,45.8 50,50" fill="#8a7048" />
              <polygon points="8,50 38,54.2 50,50 38,45.8" fill="#5c4a32" />
              <polygon points="8,50 38,54.2 50,50" fill="#8a7048" />
              <polygon points="74,26 58,42 50,50 62,38" fill="#b08948" />
              <polygon points="74,26 58,42 50,50" fill="#d7bc7a" />
              <polygon points="74,74 62,62 50,50 58,58" fill="#8d6a3a" />
              <polygon points="74,74 62,62 50,50" fill="#c4a46a" />
              <polygon points="26,74 42,58 50,50 38,62" fill="#b08948" />
              <polygon points="26,74 42,58 50,50" fill="#d7bc7a" />
              <polygon points="26,26 38,38 50,50 42,42" fill="#8d6a3a" />
              <polygon points="26,26 38,38 50,50" fill="#c4a46a" />
              <circle cx="50" cy="50" r="5.2" fill="#f6efe0" stroke="#6b4f2a" strokeWidth="1" />
              <circle cx="50" cy="50" r="2.1" fill="#7a1f1f" />
              <text x="50" y="18.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="9" fontWeight="700" fill="#7a1f1f">N</text>
            </svg>
          </span>
        </button>
      )}
    </>
  );
}

export const MapView = memo(MapViewInner);
