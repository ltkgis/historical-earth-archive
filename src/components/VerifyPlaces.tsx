"use client";

import { useEffect, useRef } from "react";
import maplibregl, { Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { RelatedPlace } from "@/lib/types";

export type DraftPlace = RelatedPlace & { keep: boolean };

export function VerifyPlaces({
  places,
  onChange,
}: {
  places: DraftPlace[];
  onChange: (places: DraftPlace[]) => void;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const placesRef = useRef(places);
  const onChangeRef = useRef(onChange);
  placesRef.current = places;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!root.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: root.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [{ id: "osm", type: "raster", source: "osm" }],
      },
      center: [-98, 39],
      zoom: 3,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    return () => {
      markers.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];
    const kept = places.filter((place) => place.keep);
    kept.forEach((place) => {
      const marker = new maplibregl.Marker({ draggable: true, color: "#8d4328" })
        .setLngLat([place.lng, place.lat])
        .addTo(map);
      marker.on("dragend", () => {
        const next = marker.getLngLat();
        onChangeRef.current(
          placesRef.current.map((entry) =>
            entry.name === place.name && entry.snippet === place.snippet
              ? { ...entry, lat: next.lat, lng: next.lng }
              : entry,
          ),
        );
      });
      markers.current.push(marker);
    });
    if (kept.length === 1) {
      map.easeTo({ center: [kept[0].lng, kept[0].lat], zoom: 8, duration: 500 });
    } else if (kept.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      kept.forEach((place) => bounds.extend([place.lng, place.lat]));
      map.fitBounds(bounds, { padding: 36, maxZoom: 10, duration: 500 });
    }
  }, [places]);

  return <div ref={root} className="verify-map" />;
}
