"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, { Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CustomMapRecord } from "@/lib/custom-maps";
import { exportMapPng } from "@/lib/map-png";

export function SavedMapView({ id }: { id: string }) {
  const node = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const [record, setRecord] = useState<CustomMapRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/maps/${encodeURIComponent(id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.map) setError("Map not found");
        else setRecord(data.map as CustomMapRecord);
      })
      .catch(() => setError("Map not found"));
  }, [id]);

  useEffect(() => {
    if (!record || !node.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: node.current,
      style: {
        version: 8,
        sources: {
          esri: {
            type: "raster",
            tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
            tileSize: 256,
            attribution: "Esri",
          },
        },
        layers: [{ id: "esri", type: "raster", source: "esri" }],
      },
      center: [-98, 39],
      zoom: 3.4,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    mapRef.current = map;
    map.on("load", async () => {
      const geo = record.payload.geography === "countries" ? "natural-earth" : record.payload.geography === "counties" ? "us-counties" : "us-states";
      const bbox = record.payload.geography === "counties" ? "&bbox=-125,24,-66,50" : "";
      const data = await fetch(`/api/vectors/${geo === "natural-earth" ? "natural-earth" : geo}?${bbox}`).then((res) => res.json());
      map.addSource("regions", { type: "geojson", data });
      map.addLayer({
        id: "regions-fill",
        type: "fill",
        source: "regions",
        paint: { "fill-color": "#f6f0e4", "fill-opacity": 0.35 },
      });
      if (record.payload.pins.length) {
        map.addSource("life-pins", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: record.payload.pins.map((pin) => ({
              type: "Feature",
              properties: { title: pin.title },
              geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
            })),
          },
        });
        map.addLayer({ id: "life-pins", type: "circle", source: "life-pins", paint: { "circle-radius": 6, "circle-color": "#8d4328" } });
      }
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [record]);

  if (error) return <main className="storymap-status"><p>{error}</p><a href="/">← Back to Archive</a></main>;
  if (!record) return <main className="storymap-status"><p>Loading map…</p></main>;
  const tweet = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${record.title} — ${typeof window !== "undefined" ? window.location.href : ""}`)}`;
  return (
    <main className="saved-map">
      <header>
        <a href="/">← Back to Archive</a>
        <h1>{record.title}</h1>
        <p>{record.subtitle}</p>
        <p className="help">{record.contributor_name} · {record.payload.citation}</p>
        <button type="button" onClick={() => void exportMapPng({ title: record.title, subtitle: record.subtitle ?? "", legend: record.payload.categories, citation: record.payload.citation })}>Export PNG</button>
        <a className="primary" href={tweet} target="_blank" rel="noreferrer">Post to X</a>
      </header>
      <div className="saved-map-canvas" ref={node} />
      <p className="help">historical-earth-archive.apps.grok.bot</p>
    </main>
  );
}
