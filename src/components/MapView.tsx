"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, { GeoJSONSource, Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MediaItem } from "@/lib/types";

const COLORS: Record<string, string> = {
  exact_georeferenced: "#0f7a4d",
  community_verified: "#1d5f9a",
  candidate: "#b7791f",
  unplaced: "#6d4aa8",
};

export type Basemap = "us-aerial" | "usgs-imagery-topo" | "usgs-topo" | "satellite" | "osm";

export const BASEMAPS: { id: Basemap; label: string }[] = [
  { id: "us-aerial", label: "US High-Res Aerial" },
  { id: "usgs-imagery-topo", label: "USGS Imagery + Topo" },
  { id: "usgs-topo", label: "USGS Topo" },
  { id: "satellite", label: "Global Satellite" },
  { id: "osm", label: "OpenStreetMap" },
];

export const NLCD_YEARS = Array.from({ length: 2025 - 1985 + 1 }, (_, index) => 1985 + index);
export const NLCD_MAX_ZOOM = 13.5;
export const CLUSTER_MAX_ZOOM = 13;

const USGS_IMAGERY = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";
const USGS_TOPO = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}";
const EOX_SATELLITE = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg";
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const NLCD_WMS =
  "https://www.mrlc.gov/geoserver/mrlc_Land-Cover-Native_conus_year_data/wms?service=WMS&version=1.1.1&request=GetMap&layers=Land-Cover-Native_conus_year_data&styles=&format=image/png&transparent=true&srs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}";

export type MapFocus = {
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
  nonce: number;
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
): maplibregl.RasterSourceSpecification {
  return {
    type: "raster",
    tiles,
    tileSize: 256,
    maxzoom,
    attribution,
    ...(bounds ? { bounds } : {}),
  };
}

function styleFor(basemap: Basemap): maplibregl.StyleSpecification {
  const sources: maplibregl.StyleSpecification["sources"] = {};
  const layers: maplibregl.LayerSpecification[] = [];
  const usBounds: [number, number, number, number] = [-179.9, 17.5, -64.0, 71.5];

  if (basemap === "us-aerial" || basemap === "satellite") {
    sources.eox = rasterSource(
      [EOX_SATELLITE],
      "Sentinel-2 cloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020)",
      18,
    );
    layers.push({ id: "eox", type: "raster", source: "eox" });
  }
  if (basemap === "us-aerial" || basemap === "usgs-imagery-topo") {
    sources.usgsImagery = rasterSource(
      [USGS_IMAGERY],
      "USGS The National Map: Orthoimagery",
      16,
      usBounds,
    );
    layers.push({ id: "usgs-imagery", type: "raster", source: "usgsImagery" });
  }
  if (basemap === "usgs-imagery-topo") {
    sources.usgsTopo = rasterSource([USGS_TOPO], "USGS The National Map: US Topo", 16, usBounds);
    layers.push({
      id: "usgs-topo-overlay",
      type: "raster",
      source: "usgsTopo",
      paint: { "raster-opacity": 0.42 },
    });
  }
  if (basemap === "usgs-topo") {
    sources.usgsTopo = rasterSource([USGS_TOPO], "USGS The National Map: US Topo", 16, usBounds);
    layers.push({ id: "usgs-topo", type: "raster", source: "usgsTopo" });
  }
  if (basemap === "osm") {
    sources.osm = rasterSource([OSM_TILES], "© OpenStreetMap contributors", 19);
    layers.push({ id: "osm", type: "raster", source: "osm" });
  }

  return {
    version: 8,
    glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
    sources,
    layers,
  };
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

function conePolygon(item: MediaItem): GeoJSON.Feature | null {
  if (item.lat === null || item.lon === null || item.camera_heading_deg === null) return null;
  const fov = item.fov_deg && item.fov_deg > 8 ? item.fov_deg : 52;
  const reach = 26;
  const ring: [number, number][] = [[item.lon, item.lat]];
  for (let angle = item.camera_heading_deg - fov / 2; angle <= item.camera_heading_deg + fov / 2; angle += 4) {
    ring.push(destination(item.lon, item.lat, angle, reach));
  }
  ring.push(destination(item.lon, item.lat, item.camera_heading_deg + fov / 2, reach));
  ring.push([item.lon, item.lat]);
  return {
    type: "Feature",
    properties: { id: item.id },
    geometry: { type: "Polygon", coordinates: [ring] },
  };
}

function whenMapReady(map: Map, fn: () => void) {
  if (map.loaded() && map.isStyleLoaded()) {
    fn();
    return;
  }
  map.once("idle", fn);
}

function conesGeojson(items: MediaItem[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: items.map(conePolygon).filter((feature): feature is GeoJSON.Feature => feature !== null),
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
        },
        geometry: { type: "Point" as const, coordinates: [item.lon as number, item.lat as number] },
      })),
  };
}

function nlcdTileUrl(year: number): string {
  return `${NLCD_WMS}&time=${year}-01-01T00:00:00.000Z`;
}

export function MapView({
  items,
  localGeojson,
  globe,
  basemap,
  placing,
  focus,
  clusterPins,
  nlcdEnabled,
  nlcdYear,
  nlcdOpacity,
  onSelect,
  onPlace,
  onZoom,
  onBounds,
}: {
  items: MediaItem[];
  localGeojson: { type: string; features?: unknown[] } | null;
  globe: boolean;
  basemap: Basemap;
  placing: boolean;
  focus: MapFocus | null;
  clusterPins: boolean;
  nlcdEnabled: boolean;
  nlcdYear: number;
  nlcdOpacity: number;
  onSelect: (id: string) => void;
  onPlace: (lat: number, lon: number) => void;
  onZoom: (zoom: number) => void;
  onBounds: (bounds: MapBounds) => void;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const onSelectRef = useRef(onSelect);
  const onPlaceRef = useRef(onPlace);
  const onZoomRef = useRef(onZoom);
  const onBoundsRef = useRef(onBounds);
  const placingRef = useRef(placing);
  const itemsRef = useRef(items);
  const clusterRef = useRef(clusterPins);
  const nlcdRef = useRef({ enabled: nlcdEnabled, year: nlcdYear, opacity: nlcdOpacity });
  const [bearing, setBearing] = useState(0);
  onSelectRef.current = onSelect;
  onPlaceRef.current = onPlace;
  onZoomRef.current = onZoom;
  onBoundsRef.current = onBounds;
  placingRef.current = placing;
  itemsRef.current = items;
  clusterRef.current = clusterPins;
  nlcdRef.current = { enabled: nlcdEnabled, year: nlcdYear, opacity: nlcdOpacity };

  const syncMarkers = (map: Map) => {
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];
    const clusteredOut = clusterRef.current && map.getZoom() <= CLUSTER_MAX_ZOOM;
    if (clusteredOut) return;
    for (const item of itemsRef.current) {
      if (item.lat === null || item.lon === null) continue;
      const el = document.createElement("button");
      el.className = "pin";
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
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(item.id);
      });
      const marker = new maplibregl.Marker({
        element: el,
        rotation: item.camera_heading_deg ?? 0,
        rotationAlignment: "map",
        pitchAlignment: "map",
      })
        .setLngLat([item.lon, item.lat])
        .addTo(map);
      markers.current.push(marker);
    }
  };

  const syncCones = (map: Map) => {
    const sourceId = "camera-cones";
    const fillId = "camera-cones-fill";
    const lineId = "camera-cones-line";
    const hide = clusterRef.current && map.getZoom() <= CLUSTER_MAX_ZOOM;
    const data = hide ? { type: "FeatureCollection" as const, features: [] } : conesGeojson(itemsRef.current);
    const existing = map.getSource(sourceId) as GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data);
      return;
    }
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
              "#1b1712",
              8,
              "#6d311c",
              16,
              "#8d4328",
            ],
            "circle-radius": ["step", ["get", "point_count"], 16, 8, 20, 16, 26],
            "circle-stroke-width": 2,
            "circle-stroke-color": "#f6f0e4",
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
            "text-color": "#f6f0e4",
            "text-halo-color": "#1b1712",
            "text-halo-width": 1,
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
            ["get", "status"],
            "exact_georeferenced",
            COLORS.exact_georeferenced,
            "community_verified",
            COLORS.community_verified,
            "unplaced",
            COLORS.unplaced,
            COLORS.candidate,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": clustered ? 1 : 0,
          "circle-stroke-opacity": clustered ? 1 : 0,
        },
      });
    }
    const showDots = clustered && map.getZoom() <= CLUSTER_MAX_ZOOM;
    if (map.getLayer("archive-unclustered")) {
      map.setPaintProperty("archive-unclustered", "circle-opacity", showDots ? 1 : 0);
      map.setPaintProperty("archive-unclustered", "circle-stroke-opacity", showDots ? 1 : 0);
    }
  };

  const syncNlcd = (map: Map) => {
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

  const syncAll = (map: Map) => {
    try {
      syncNlcd(map);
      syncCones(map);
      syncPins(map);
      syncMarkers(map);
    } catch {
      map.once("idle", () => syncAll(map));
    }
  };

  useEffect(() => {
    if (!root.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: root.current,
      style: styleFor(basemap),
      center: [10, 24],
      zoom: 1.6,
      maxZoom: 20,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true, showCompass: false }), "bottom-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 140, unit: "imperial" }), "bottom-right");
    map.on("click", (event) => {
      if (placingRef.current) {
        onPlaceRef.current(event.lngLat.lat, event.lngLat.lng);
        return;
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
        void source.getClusterExpansionZoom(clusterId).then((zoom) => {
          map.easeTo({ center: coordinates, zoom, duration: 700 });
        });
        return;
      }
      if (map.getZoom() <= CLUSTER_MAX_ZOOM && clusterRef.current && map.getLayer("archive-unclustered")) {
        const pinHits = map.queryRenderedFeatures(event.point, { layers: ["archive-unclustered"] });
        const id = pinHits[0]?.properties?.id;
        if (typeof id === "string") onSelectRef.current(id);
      }
    });
    const reportView = () => {
      setBearing(map.getBearing());
      onZoomRef.current(map.getZoom());
      const bounds = map.getBounds();
      onBoundsRef.current({
        west: bounds.getWest(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        north: bounds.getNorth(),
      });
      syncMarkers(map);
      try {
        syncCones(map);
        syncPins(map);
        syncNlcd(map);
      } catch {
        // style reload can race the first zoom event
      }
    };
    map.on("zoom", reportView);
    map.on("moveend", reportView);
    map.on("zoomend", reportView);
    map.on("rotate", () => setBearing(map.getBearing()));
    map.on("load", () => {
      map.resize();
      reportView();
      syncAll(map);
    });
    requestAnimationFrame(() => map.resize());
    mapRef.current = map;
    return () => {
      markers.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
    };
    // initial mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(styleFor(basemap));
    const restore = () => syncAll(map);
    map.once("idle", restore);
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      try {
        map.setProjection({ type: globe ? "globe" : "mercator" });
      } catch {
        // older style reloads can race projection changes
      }
    };
    whenMapReady(map, apply);
  }, [globe, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => syncAll(map);
    apply();
    whenMapReady(map, apply);
  }, [items, clusterPins, nlcdEnabled, nlcdYear, nlcdOpacity, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => syncLocal(map, localGeojson);
    whenMapReady(map, apply);
  }, [localGeojson, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const fly = () => {
      if (focus.center && focus.zoom) {
        map.flyTo({
          center: focus.center,
          zoom: focus.zoom,
          duration: 1400,
          essential: true,
        });
        return;
      }
      if (!focus.bounds) return;
      map.fitBounds(focus.bounds, {
        padding: { top: 170, bottom: 190, left: 48, right: 48 },
        maxZoom: 18.6,
        duration: 1400,
      });
    };
    fly();
    whenMapReady(map, fly);
  }, [focus]);

  return (
    <>
      <div ref={root} className="map-root" />
      <button
        type="button"
        className="north-arrow"
        aria-label="Reset map bearing to north"
        title="Reset to north"
        onClick={() => mapRef.current?.easeTo({ bearing: 0, duration: 400 })}
      >
        <span className="north-arrow-dial" style={{ transform: `rotate(${-bearing}deg)` }}>
          <span className="north-arrow-n">N</span>
          <span className="north-arrow-needle" />
        </span>
      </button>
    </>
  );
}
