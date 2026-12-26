"use client";

import { useEffect, useRef } from "react";
import maplibregl, { GeoJSONSource, Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MediaItem } from "@/lib/types";

const COLORS: Record<string, string> = {
  exact_georeferenced: "#0f7a4d",
  community_verified: "#1d5f9a",
  candidate: "#b7791f",
  unplaced: "#6d4aa8",
};

type Basemap = "satellite" | "streets" | "topo";

export type MapFocus = {
  bounds: [[number, number], [number, number]];
  nonce: number;
};

function styleFor(basemap: Basemap): maplibregl.StyleSpecification {
  const tiles =
    basemap === "satellite"
      ? {
          tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg"],
          attribution: "Sentinel-2 cloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020)",
        }
      : basemap === "topo"
        ? {
            tiles: ["https://tile.opentopomap.org/{z}/{x}/{y}.png"],
            attribution: "© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)",
          }
        : {
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            attribution: "© OpenStreetMap contributors",
          };
  const maxzoom = basemap === "satellite" ? 18 : basemap === "topo" ? 17 : 19;
  return {
    version: 8,
    sources: {
      base: {
        type: "raster",
        tiles: tiles.tiles,
        tileSize: 256,
        maxzoom,
        attribution: tiles.attribution,
      },
    },
    layers: [{ id: "base", type: "raster", source: "base" }],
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

export function MapView({
  items,
  localGeojson,
  globe,
  basemap,
  placing,
  focus,
  onSelect,
  onPlace,
}: {
  items: MediaItem[];
  localGeojson: { type: string; features?: unknown[] } | null;
  globe: boolean;
  basemap: Basemap;
  placing: boolean;
  focus: MapFocus | null;
  onSelect: (id: string) => void;
  onPlace: (lat: number, lon: number) => void;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const onSelectRef = useRef(onSelect);
  const onPlaceRef = useRef(onPlace);
  const placingRef = useRef(placing);
  onSelectRef.current = onSelect;
  onPlaceRef.current = onPlace;
  placingRef.current = placing;

  useEffect(() => {
    if (!root.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: root.current,
      style: styleFor(basemap),
      center: [10, 24],
      zoom: 1.6,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    map.on("click", (event) => {
      if (!placingRef.current) return;
      onPlaceRef.current(event.lngLat.lat, event.lngLat.lng);
    });
    map.on("load", () => map.resize());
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
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];
    for (const item of items) {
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
  }, [items]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const sourceId = "camera-cones";
    const fillId = "camera-cones-fill";
    const lineId = "camera-cones-line";
    const data = conesGeojson(items);
    const apply = () => {
      try {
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
          paint: {
            "fill-color": "#c45c26",
            "fill-opacity": 0.32,
          },
        });
        map.addLayer({
          id: lineId,
          type: "line",
          source: sourceId,
          paint: {
            "line-color": "#6d311c",
            "line-width": 1.4,
          },
        });
      } catch {
        map.once("idle", apply);
      }
    };
    apply();
    whenMapReady(map, apply);
  }, [items, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const sourceId = "local-preview";
    const layerId = "local-preview-circles";
    const apply = () => {
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      if (!localGeojson) return;
      map.addSource(sourceId, { type: "geojson", data: localGeojson as GeoJSON.GeoJSON });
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
    whenMapReady(map, apply);
  }, [localGeojson, basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const fly = () => {
      map.fitBounds(focus.bounds, {
        padding: { top: 170, bottom: 190, left: 48, right: 48 },
        maxZoom: 18.6,
        duration: 1400,
      });
    };
    fly();
    whenMapReady(map, fly);
  }, [focus]);

  return <div ref={root} className="map-root" />;
}
