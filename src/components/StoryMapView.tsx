"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MediaItem } from "@/lib/types";
import { isArticleStory, isSubstackStory, spreadStoryStops, storyIntro, storyRoute, storySourceLabel, storyStopZoom, storyStops } from "@/lib/stories";
import { SourceBadge } from "./SourceBadge";
import { GrokLookup } from "./GrokLookup";
import { annotateArticleStops, type SubstackArticle } from "@/lib/substack";

export function StoryMapView({ slug }: { slug: string }) {
  const [item, setItem] = useState<MediaItem | null>(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [readerTab, setReaderTab] = useState<"story" | "grok">("story");
  const [article, setArticle] = useState<SubstackArticle | null>(null);
  const [articleNote, setArticleNote] = useState("");
  const [photos, setPhotos] = useState<{ url: string; caption: string; lat: number | null; lng: number | null; keep?: boolean }[]>([]);
  const photoMarkers = useRef<Marker[]>([]);
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(`/api/items/${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.item) setError("Story not found");
        else setItem(data.item as MediaItem);
      })
      .catch(() => setError("Story not found"));
  }, [slug]);

  useEffect(() => {
    if (!item?.source_url || !isSubstackStory(item)) {
      setArticle(null);
      return;
    }
    fetch(`/api/substack-article?url=${encodeURIComponent(item.source_url)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.article?.html) {
          setArticle(data.article as SubstackArticle);
          setArticleNote("");
        } else {
          setArticle(null);
          setArticleNote("The full Substack article could not be loaded. Showing the archive excerpt and stops.");
        }
      })
      .catch(() => {
        setArticle(null);
        setArticleNote("The full Substack article could not be loaded. Showing the archive excerpt and stops.");
      });
  }, [item]);

  useEffect(() => {
    if (!item || (!isSubstackStory(item) && !isArticleStory(item))) {
      setPhotos([]);
      return;
    }
    fetch(`/api/article-photos?item=${encodeURIComponent(item.id)}`)
      .then((res) => res.json())
      .then((data) => setPhotos(Array.isArray(data.photos) ? data.photos : []))
      .catch(() => setPhotos([]));
  }, [item]);

  const stops = useMemo(() => (item ? storyStops(item) : []), [item]);
  const markerStops = useMemo(() => spreadStoryStops(stops), [stops]);
  const route = useMemo(() => (item ? storyRoute(item) : []), [item]);
  const intro = useMemo(() => (item ? storyIntro(item) : []), [item]);

  useEffect(() => {
    if (!item || !mapNode.current || mapRef.current) return;
    const first = stops[0];
    const map = new maplibregl.Map({
      container: mapNode.current,
      style: {
        version: 8,
        sources: {
          esri: {
            type: "raster",
            tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
            tileSize: 256,
            maxzoom: 19,
            attribution: "Esri, Maxar, Earthstar Geographics, and the GIS User Community",
          },
        },
        layers: [{ id: "esri", type: "raster", source: "esri" }],
      },
      center: first ? [first.lng, first.lat] : [-80.59, 41.05],
      zoom: first ? storyStopZoom(stops, 0) : 12,
      pitch: 52,
      bearing: -18,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    map.on("load", () => {
      if (route.length >= 2) {
        map.addSource("story-route", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } },
        });
        map.addLayer({
          id: "story-route-casing",
          type: "line",
          source: "story-route",
          paint: { "line-color": "#1b1712", "line-width": 7, "line-opacity": 0.55 },
        });
        map.addLayer({
          id: "story-route",
          type: "line",
          source: "story-route",
          paint: { "line-color": "#f6f0e4", "line-width": 4, "line-opacity": 0.95 },
        });
      }
      map.resize();
      setMapReady(true);
    });
    mapRef.current = map;
    const resize = () => map.resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      markers.current.forEach((marker) => marker.remove());
      markers.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [item, route, stops]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !stops.length) return;
    markers.current.forEach((marker) => marker.remove());
    markers.current = markerStops.map((stop, index) => {
      const node = document.createElement("button");
      node.type = "button";
      node.className = `story-pin ${index === active ? "is-active" : ""}`;
      node.textContent = String(index + 1);
      node.style.zIndex = index === active ? "3" : "1";
      node.setAttribute("aria-label", `Stop ${index + 1}: ${stops[index]?.name ?? stop.name}`);
      node.addEventListener("click", () => jumpTo(index));
      return new maplibregl.Marker({ element: node }).setLngLat([stop.lng, stop.lat]).addTo(map);
    });
  }, [active, mapReady, markerStops, stops]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    photoMarkers.current.forEach((marker) => marker.remove());
    photoMarkers.current = photos.filter((photo) => photo.keep !== false && photo.lat !== null && photo.lng !== null).map((photo, index) => {
      const node = document.createElement("button");
      node.type = "button";
      node.className = "story-photo-pin";
      node.title = photo.caption || "Article photo";
      node.style.backgroundImage = `url("${photo.url}")`;
      node.addEventListener("click", () => {
        const image = [...(scrollRef.current?.querySelectorAll("img") ?? [])].find((entry) => entry.getAttribute("src") === photo.url);
        image?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return new maplibregl.Marker({ element: node }).setLngLat([photo.lng as number, photo.lat as number]).addTo(map);
    });
  }, [photos, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    const stop = stops[active];
    if (!map || !mapReady || !stop) return;
    map.flyTo({
      center: [stop.lng, stop.lat],
      zoom: storyStopZoom(stops, active),
      pitch: 58,
      bearing: -12 + active * 8,
      duration: 1400,
      essential: true,
    });
  }, [active, mapReady, stops]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !stops.length) return;
    const sections = [...root.querySelectorAll<HTMLElement>("[data-stop]")];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const index = Number(visible?.target.getAttribute("data-stop"));
        if (Number.isFinite(index)) setActive(index);
      },
      { root, rootMargin: "-28% 0px -42% 0px", threshold: [0.2, 0.45, 0.7] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [stops.length, item, article]);

  function jumpTo(index: number) {
    setActive(index);
    scrollRef.current?.querySelector(`[data-stop="${index}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (error) {
    return (
      <main className="storymap storymap-status">
        <p>{error}</p>
        <a href="/">← Back to Map</a>
      </main>
    );
  }
  if (!item) return <main className="storymap storymap-status"><p>Loading story…</p></main>;

  return (
    <main className={`storymap ${isSubstackStory(item) ? "substack-story" : isArticleStory(item) ? "x-story" : ""}`}>
      <div className="storymap-copy" ref={scrollRef}>
        <a className="storymap-back" href="/">← Back to Map</a>
        <p className="help">Scrollytelling StoryMap</p>
        {isSubstackStory(item) && <SourceBadge kind="substack" />}
        {isArticleStory(item) && <SourceBadge kind="x" />}
        <div className="chip-row">
          <button type="button" className={`chip ${readerTab === "story" ? "on" : ""}`} onClick={() => setReaderTab("story")}>Story</button>
          <button type="button" className={`chip ${readerTab === "grok" ? "on" : ""}`} onClick={() => setReaderTab("grok")}>Grok</button>
        </div>
        {readerTab === "grok" && (
          <GrokLookup title={item.title} era={item.date_label || item.capture_date || ""} place={stops[active]?.name} />
        )}
        <h1>{item.title}</h1>
        <p className="storymap-byline">
          <strong>{item.contributor_name}</strong>
          {item.contributor_handle ? ` · ${item.contributor_handle}` : ""}
        </p>
        <p className="help">{item.date_label || item.capture_date || "Date unknown"}</p>
        {item.source_url && (
          <p>
            <a href={item.source_url} target="_blank" rel="noopener noreferrer">{isSubstackStory(item) ? "View original on Substack" : storySourceLabel(item)}</a>
          </p>
        )}
        {articleNote && <p className="help">{articleNote}</p>}
        {article && readerTab === "story" && (
          <article className="substack-article">
            {article.subtitle && !article.text.startsWith(article.subtitle.slice(0, 40)) && <p className="storymap-intro">{article.subtitle}</p>}
            <div dangerouslySetInnerHTML={{ __html: annotateArticleStops(article.html, stops) }} />
          </article>
        )}
        {!article && intro.map((paragraph) => <p key={paragraph} className="storymap-intro">{paragraph}</p>)}
        <nav className="storymap-jumps" aria-label="Story stops">
          {stops.map((stop, index) => (
            <button key={`${stop.name}-${index}`} type="button" className={index === active ? "active" : ""} onClick={() => jumpTo(index)}>
              {index + 1}. {stop.name}
            </button>
          ))}
        </nav>
        {!article && stops.map((stop, index) => (
          <section key={`${stop.name}-${index}`} className={`story-stop ${index === active ? "is-active" : ""}`} data-stop={index}>
            <p className="help">Stop {index + 1} of {stops.length}</p>
            <h2>{stop.name}</h2>
            <p>{stop.snippet || item.description}</p>
            {stop.note && stop.note !== stop.snippet && <p className="help">{stop.note}</p>}
            {stop.confidence && <p className="help">Location confidence: {stop.confidence}</p>}
            <button type="button" onClick={() => jumpTo(index)}>Show this stop on the map</button>
          </section>
        ))}
        {item.source_url && (
          <p>
            <a href={item.source_url} target="_blank" rel="noreferrer">{storySourceLabel(item)}</a>
          </p>
        )}
        <p className="storymap-credit">Historical Earth Archive · From Street Corners to Deep Sky · LTK GIS Consulting</p>
      </div>
      <div className="storymap-map" ref={mapNode} />
    </main>
  );
}
