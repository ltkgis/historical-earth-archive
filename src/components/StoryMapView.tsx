"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { Map, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MediaItem } from "@/lib/types";
import { GrokMark } from "./BrandPills";
import {
  bookRegionEra,
  isArticleStory,
  isBookItem,
  isSubstackStory,
  splitStoryRoute,
  spreadStoryStops,
  storyFollowBearing,
  storyIntro,
  storyRoute,
  storySourceLabel,
  storyStopZoom,
  storyStops,
} from "@/lib/stories";
import { SourceBadge } from "./SourceBadge";
import { GrokLookup, grokHref, grokQuestion } from "./GrokLookup";
import { annotateArticleStops, type SubstackArticle } from "@/lib/substack";
import { articlePhotoKey } from "@/lib/article-photo-key";
import type { BookReader } from "@/lib/book-reader";
import { loadXArticleReaders, paragraphStopIndex, xArticleReader, type XArticleReader } from "@/lib/x-article-reader";

type StoryPhoto = { url: string; caption: string; alt?: string; paragraph?: string; lat: number | null; lng: number | null; keep?: boolean };

function storyTown(item: MediaItem) {
  const hay = `${item.title} ${item.collection_name ?? ""} ${item.description ?? ""} ${item.excerpt ?? ""}`;
  if (/struthers/i.test(hay)) return "Struthers, Ohio";
  if (/cloudcroft/i.test(hay)) return "Cloudcroft, New Mexico";
  if (/youngstown/i.test(hay)) return "Youngstown, Ohio";
  return "";
}

function lineFeature(coordinates: [number, number][]) {
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "LineString" as const, coordinates: coordinates.length >= 2 ? coordinates : [] },
  };
}

function bindScrollAnchors(root: HTMLElement, stops: { name: string }[]) {
  const article = root.querySelector<HTMLElement>(".substack-article") ?? root;
  const blocks = [...article.querySelectorAll<HTMLElement>("p, h1, h2, h3, h4, figure, blockquote, li, .story-stop, .article-stop")];
  if (!blocks.length || !stops.length) return [] as HTMLElement[];
  const used = new Set<HTMLElement>();
  return stops.map((stop, index) => {
    const existing = root.querySelector<HTMLElement>(`[data-story-anchor="${index}"]`);
    if (existing) {
      used.add(existing);
      existing.setAttribute("data-stop", String(index));
      return existing;
    }
    const needle = stop.name.toLowerCase();
    const token = needle.replace(/[^a-z0-9]+/g, " ").split(" ").find((part) => part.length > 3) ?? needle;
    let match = blocks.find((block) => !used.has(block) && (block.textContent ?? "").toLowerCase().includes(needle));
    if (!match) match = blocks.find((block) => !used.has(block) && (block.textContent ?? "").toLowerCase().includes(token));
    if (!match) {
      const slot = Math.min(blocks.length - 1, Math.round((index / Math.max(stops.length - 1, 1)) * (blocks.length - 1)));
      match = blocks[slot] ?? blocks[blocks.length - 1];
    }
    used.add(match);
    match.setAttribute("data-stop", String(index));
    match.setAttribute("data-story-anchor", String(index));
    return match;
  });
}

export const StoryMapView = memo(function StoryMapView({ slug }: { slug: string }) {
  const [item, setItem] = useState<MediaItem | null>(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [overview, setOverview] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [readerTab, setReaderTab] = useState<"story" | "grok">("story");
  const [article, setArticle] = useState<SubstackArticle | null>(null);
  const [articleNote, setArticleNote] = useState("");
  const [book, setBook] = useState<BookReader | null>(null);
  const [photos, setPhotos] = useState<StoryPhoto[]>([]);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [grokAsk, setGrokAsk] = useState("");
  const [askPill, setAskPill] = useState<{ text: string; top: number; left: number } | null>(null);
  const activePhotoRef = useRef<string | null>(null);
  activePhotoRef.current = activePhoto;
  const photoMarkers = useRef<Marker[]>([]);
  const mapNode = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const markers = useRef<Marker[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const articleHostRef = useRef<HTMLDivElement | null>(null);
  const writtenHtmlRef = useRef("");
  const overviewRef = useRef(false);
  overviewRef.current = overview;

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
    if (!item || (!isSubstackStory(item) && !isArticleStory(item) && !isBookItem(item))) {
      setPhotos([]);
      return;
    }
    if (isBookItem(item) || isArticleStory(item)) return;
    fetch(`/api/article-photos?item=${encodeURIComponent(item.id)}`)
      .then((res) => res.json())
      .then((data) => setPhotos(Array.isArray(data.photos) ? data.photos : []))
      .catch(() => setPhotos([]));
  }, [item]);

  useEffect(() => {
    if (!item || !isBookItem(item)) {
      setBook(null);
      return;
    }
    fetch(`/api/book-reader?item=${encodeURIComponent(item.id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.chapters) {
          setBook(null);
          setArticleNote(data.error || "The book reader could not be loaded.");
          return;
        }
        setBook(data as BookReader);
        setPhotos(Array.isArray(data.photos) ? data.photos : []);
        setArticleNote(data.note || "");
      })
      .catch(() => {
        setBook(null);
        setArticleNote("The book reader could not be loaded. Showing the archive stops.");
      });
  }, [item]);

  const stops = useMemo(() => (item ? storyStops(item) : []), [item]);
  const markerStops = useMemo(() => spreadStoryStops(stops), [stops]);
  const route = useMemo(() => (item ? storyRoute(item) : []), [item]);
  const intro = useMemo(() => (item ? storyIntro(item) : []), [item]);
  const annotatedHtml = useMemo(() => (article ? annotateArticleStops(article.html, stops) : ""), [article, stops]);
  const [xArticle, setXArticle] = useState<XArticleReader | null>(null);
  useEffect(() => {
    if (!item || !isArticleStory(item)) {
      setXArticle(null);
      return;
    }
    let cancelled = false;
    loadXArticleReaders().then(() => {
      if (!cancelled) setXArticle(xArticleReader(item.source_url));
    }).catch(() => {
      if (!cancelled) setXArticle(null);
    });
    return () => { cancelled = true; };
  }, [item]);

  useEffect(() => {
    if (!item || !xArticle) return;
    const anchor = stops[0];
    const urls = [xArticle.coverImageUrl, ...xArticle.inlineImageUrls].filter(Boolean);
    setPhotos(urls.map((url, index) => ({
      url,
      caption: index === 0 ? `${xArticle.title} cover` : `${xArticle.title} photo ${index}`,
      alt: xArticle.title,
      lat: anchor?.lat ?? null,
      lng: anchor?.lng ?? null,
      keep: true,
    })));
  }, [item, xArticle, stops]);

  useEffect(() => {
    const host = articleHostRef.current;
    if (!host || !annotatedHtml) return;
    if (writtenHtmlRef.current !== annotatedHtml) {
      host.innerHTML = annotatedHtml;
      writtenHtmlRef.current = annotatedHtml;
    }
  }, [annotatedHtml, readerTab]);
  const accent = item && isSubstackStory(item) ? "#FF6719" : item && isArticleStory(item) ? "#E7E9EA" : item && isBookItem(item) ? "#7c4a1e" : "#c45c26";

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
      pitch: 50,
      bearing: storyFollowBearing(stops, 0),
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    map.on("load", () => {
      map.addSource("story-route-traveled", { type: "geojson", data: lineFeature([]) });
      map.addSource("story-route-upcoming", { type: "geojson", data: lineFeature(route) });
      map.addLayer({
        id: "story-route-upcoming",
        type: "line",
        source: "story-route-upcoming",
        paint: { "line-color": "#f6f0e4", "line-width": 3, "line-opacity": 0.55, "line-dasharray": [1.4, 1.6] },
      });
      map.addLayer({
        id: "story-route-traveled-glow",
        type: "line",
        source: "story-route-traveled",
        paint: { "line-color": accent, "line-width": 12, "line-opacity": 0.35, "line-blur": 1.4 },
      });
      map.addLayer({
        id: "story-route-traveled",
        type: "line",
        source: "story-route-traveled",
        paint: { "line-color": accent, "line-width": 5, "line-opacity": 0.98 },
      });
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
  }, [item, route, stops, accent]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !stops.length) return;
    markers.current.forEach((marker) => marker.remove());
    markers.current = markerStops.map((stop, index) => {
      const node = document.createElement("button");
      node.type = "button";
      node.className = `story-pin ${index === active ? "is-active" : ""} ${index < active ? "is-done" : ""}`;
      const number = document.createElement("span");
      number.textContent = String(index + 1);
      node.appendChild(number);
      if (index === active) {
        const label = document.createElement("em");
        label.textContent = stops[index]?.name ?? stop.name;
        node.appendChild(label);
      }
      node.style.zIndex = index === active ? "4" : "1";
      node.setAttribute("aria-label", `Stop ${index + 1}: ${stops[index]?.name ?? stop.name}`);
      node.addEventListener("click", () => jumpTo(index));
      return new maplibregl.Marker({ element: node, anchor: "center" }).setLngLat([stop.lng, stop.lat]).addTo(map);
    });
  }, [active, mapReady, markerStops, stops]);

  function flyToPhoto(photo: StoryPhoto) {
    const map = mapRef.current;
    if (!map || photo.lat === null || photo.lng === null) return;
    setOverview(false);
    if (activePhotoRef.current && articlePhotoKey(activePhotoRef.current) === articlePhotoKey(photo.url)) return;
    activePhotoRef.current = photo.url;
    setActivePhoto(photo.url);
    map.flyTo({
      center: [photo.lng, photo.lat],
      zoom: 16.5,
      pitch: 50,
      duration: 1400,
      essential: true,
      curve: 1.3,
    });
  }

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    photoMarkers.current.forEach((marker) => marker.remove());
    photoMarkers.current = photos.filter((photo) => photo.keep !== false && photo.lat !== null && photo.lng !== null).map((photo) => {
      const node = document.createElement("button");
      node.type = "button";
      const active = activePhoto ? articlePhotoKey(activePhoto) === articlePhotoKey(photo.url) : false;
      node.className = `story-photo-pin ${active ? "is-active" : ""}`;
      node.title = photo.caption || photo.alt || "Article photo";
      node.style.backgroundImage = `url("${photo.url}")`;
      if (active) {
        const label = document.createElement("em");
        label.textContent = photo.caption || photo.alt || "Article photo";
        node.appendChild(label);
      }
      node.addEventListener("click", () => {
        flyToPhoto(photo);
        const image = [...(scrollRef.current?.querySelectorAll("img") ?? [])].find((entry) => articlePhotoKey(entry.getAttribute("src") || "") === articlePhotoKey(photo.url));
        image?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return new maplibregl.Marker({ element: node }).setLngLat([photo.lng as number, photo.lat as number]).addTo(map);
    });
  }, [photos, mapReady, activePhoto]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const split = splitStoryRoute(route, stops, active);
    const traveled = map.getSource("story-route-traveled") as maplibregl.GeoJSONSource | undefined;
    const upcoming = map.getSource("story-route-upcoming") as maplibregl.GeoJSONSource | undefined;
    traveled?.setData(lineFeature(split.traveled.length >= 2 ? split.traveled : []));
    upcoming?.setData(lineFeature(split.upcoming.length >= 2 ? split.upcoming : route));
  }, [active, mapReady, route, stops]);

  useEffect(() => {
    const map = mapRef.current;
    const stop = stops[active];
    if (!map || !mapReady || !stop || overview || activePhoto || activePhotoRef.current) return;
    map.flyTo({
      center: [stop.lng, stop.lat],
      zoom: storyStopZoom(stops, active),
      pitch: 50,
      bearing: storyFollowBearing(stops, active),
      duration: 1600,
      essential: true,
      curve: 1.35,
    });
  }, [active, mapReady, stops, overview, activePhoto]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !stops.length || readerTab !== "story") return;
    const anchors = bindScrollAnchors(root, stops);
    const activateFromScroll = () => {
      if (overviewRef.current || activePhotoRef.current) return;
      if (root.scrollTop < 48) {
        setActive(0);
        return;
      }
      const rootBox = root.getBoundingClientRect();
      const readingLine = rootBox.top + rootBox.height * 0.32;
      let best = 0;
      let bestDist = Infinity;
      anchors.forEach((anchor, index) => {
        const box = anchor.getBoundingClientRect();
        const dist = Math.abs(box.top - readingLine);
        if (box.bottom > rootBox.top && box.top < rootBox.bottom && dist < bestDist) {
          bestDist = dist;
          best = index;
        }
      });
      if (bestDist === Infinity) {
        const maxScroll = Math.max(1, root.scrollHeight - root.clientHeight);
        best = Math.min(stops.length - 1, Math.round((root.scrollTop / maxScroll) * (stops.length - 1)));
      }
      setActive((current) => (current === best ? current : best));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (overviewRef.current || activePhotoRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const index = Number(visible?.target.getAttribute("data-story-anchor") ?? visible?.target.getAttribute("data-stop"));
        if (Number.isFinite(index)) setActive(index);
      },
      { root, rootMargin: "-24% 0px -46% 0px", threshold: [0.15, 0.4, 0.7] },
    );
    anchors.forEach((anchor) => observer.observe(anchor));
    root.addEventListener("scroll", activateFromScroll, { passive: true });
    activateFromScroll();
    return () => {
      observer.disconnect();
      root.removeEventListener("scroll", activateFromScroll);
    };
  }, [stops, item, article, readerTab]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-stop]").forEach((section) => {
      section.classList.toggle("is-active", Number(section.getAttribute("data-stop")) === active);
    });
  }, [active, article, item, readerTab]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || readerTab !== "story" || !photos.length) return;
    const located = photos.filter((photo) => photo.keep !== false && photo.lat !== null && photo.lng !== null);
    const figures: HTMLElement[] = [];
    root.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
      const photo = located.find((entry) => articlePhotoKey(entry.url) === articlePhotoKey(image.getAttribute("src") || ""));
      if (!photo) return;
      const figure = image.closest("figure") ?? image.parentElement;
      if (!figure) return;
      figure.classList.add("story-photo-figure");
      figure.setAttribute("data-photo-url", photo.url);
      image.style.cursor = "pointer";
      image.onclick = () => flyToPhoto(photo);
      if (!figure.querySelector(".story-photo-map-badge")) {
        const badge = document.createElement("button");
        badge.type = "button";
        badge.className = "story-photo-map-badge";
        badge.textContent = "📍 View on map";
        badge.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          flyToPhoto(photo);
        });
        figure.appendChild(badge);
      }
      figures.push(figure);
    });
    const observer = new IntersectionObserver(
      (entries) => {
        if (overviewRef.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const url = visible?.target.getAttribute("data-photo-url");
        const photo = located.find((entry) => entry.url === url);
        if (photo) flyToPhoto(photo);
        else if (!entries.some((entry) => entry.isIntersecting)) setActivePhoto(null);
      },
      { root, rootMargin: "-26% 0px -44% 0px", threshold: [0.2, 0.45, 0.7] },
    );
    figures.forEach((figure) => observer.observe(figure));
    const onScroll = () => {
      const rootBox = root.getBoundingClientRect();
      const bandTop = rootBox.top + rootBox.height * 0.26;
      const bandBottom = rootBox.bottom - rootBox.height * 0.44;
      const hit = figures.find((figure) => {
        const box = figure.getBoundingClientRect();
        return box.bottom > bandTop && box.top < bandBottom;
      });
      if (!hit) {
        activePhotoRef.current = null;
        setActivePhoto(null);
      }
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      root.removeEventListener("scroll", onScroll);
    };
  }, [photos, article, annotatedHtml, readerTab, mapReady]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root || readerTab !== "story") return;
    const readSelection = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? "";
      if (!selection || selection.rangeCount === 0 || text.length < 2) {
        setAskPill(null);
        return;
      }
      const range = selection.getRangeAt(0);
      const node = range.commonAncestorContainer;
      const host = node instanceof Element ? node : node.parentElement;
      if (!host || !root.contains(host)) {
        setAskPill(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      if (!rect.width && !rect.height) {
        setAskPill(null);
        return;
      }
      setAskPill({
        text,
        top: Math.max(8, rect.top - 10),
        left: Math.min(window.innerWidth - 16, Math.max(16, rect.left + rect.width / 2)),
      });
    };
    const onScroll = () => setAskPill(null);
    document.addEventListener("mouseup", readSelection);
    document.addEventListener("selectionchange", readSelection);
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mouseup", readSelection);
      document.removeEventListener("selectionchange", readSelection);
      root.removeEventListener("scroll", onScroll);
    };
  }, [readerTab, article, item]);

  function askGrokAbout(text: string) {
    if (!item) return;
    const town = storyTown(item);
    const era = item.date_label || item.capture_date || "";
    const question = grokQuestion(text, item.title, town || stops[active]?.name || "", era);
    setGrokAsk(text);
    setReaderTab("grok");
    setAskPill(null);
    window.open(grokHref(question), "_blank", "noopener,noreferrer");
  }

  function jumpTo(index: number) {
    setOverview(false);
    setActivePhoto(null);
    setActive(index);
    const target = scrollRef.current?.querySelector(`[data-story-anchor="${index}"], [data-stop="${index}"]`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function showOverview() {
    const map = mapRef.current;
    if (!map || !stops.length) return;
    setActivePhoto(null);
    setOverview(true);
    const bounds = stops.reduce(
      (next, stop) => next.extend([stop.lng, stop.lat]),
      new maplibregl.LngLatBounds([stops[0].lng, stops[0].lat], [stops[0].lng, stops[0].lat]),
    );
    map.fitBounds(bounds, { padding: 72, pitch: 0, bearing: 0, duration: 1200, maxZoom: 14.2, essential: true });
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
    <main className={`storymap ${isSubstackStory(item) ? "substack-story" : isArticleStory(item) ? "x-story" : isBookItem(item) ? "book-story" : ""}`}>
      <div
        className="storymap-copy"
        ref={scrollRef}
        onMouseUp={() => {
          const selection = window.getSelection();
          const text = selection?.toString().trim() ?? "";
          if (!selection || selection.rangeCount === 0 || text.length < 2) {
            setAskPill(null);
            return;
          }
          const range = selection.getRangeAt(0);
          const node = range.commonAncestorContainer;
          const host = node instanceof Element ? node : node.parentElement;
          if (!host || !scrollRef.current?.contains(host)) {
            setAskPill(null);
            return;
          }
          const rect = range.getBoundingClientRect();
          setAskPill({
            text,
            top: Math.max(8, rect.top - 10),
            left: Math.min(window.innerWidth - 16, Math.max(16, rect.left + rect.width / 2)),
          });
        }}
      >
        <a className="storymap-back" href="/">← Back to Map</a>
        <p className="help">{isBookItem(item) ? "Book StoryMap" : "Scrollytelling StoryMap"}</p>
        {isSubstackStory(item) && <SourceBadge kind="substack" />}
        {isArticleStory(item) && <SourceBadge kind="x" />}
        {isBookItem(item) && <SourceBadge kind="book" />}
        <div className="chip-row">
          <button type="button" className={`chip ${readerTab === "story" ? "on" : ""}`} onClick={() => setReaderTab("story")}>Story</button>
          <button type="button" className={`chip ${readerTab === "grok" ? "on" : ""}`} onClick={() => setReaderTab("grok")}>Grok</button>
        </div>
        {readerTab === "grok" && (
          <GrokLookup title={item.title} era={item.date_label || item.capture_date || ""} place={storyTown(item) || stops[active]?.name} presetAsk={grokAsk} />
        )}
        <h1>{item.title}</h1>
        {isBookItem(item) ? (
          <div className="book-masthead">
            <p className="storymap-byline"><strong>{book?.author || "Author"}</strong></p>
            <p className="help">{item.date_label || item.capture_year || "Publication year unknown"}</p>
            <span className="book-era">{bookRegionEra(item)}</span>
            {(book?.sourceUrl || item.gutenberg_url || item.source_url) && (
              <p>
                <a href={book?.sourceUrl || item.gutenberg_url || item.source_url || "#"} target="_blank" rel="noopener noreferrer">Original source ↗</a>
              </p>
            )}
          </div>
        ) : (
          <>
            <p className="storymap-byline">
              <strong>{item.contributor_name}</strong>
              {item.contributor_handle ? ` · ${item.contributor_handle}` : ""}
            </p>
            <p className="help">{item.date_label || item.capture_date || "Date unknown"}</p>
            {item.source_url && (
              <p>
                <a href={item.source_url} target="_blank" rel="noopener noreferrer">Original source ↗</a>
              </p>
            )}
          </>
        )}
        {articleNote && <p className="help">{articleNote}</p>}
        {xArticle && readerTab === "story" && (
          <article className="x-article-reader">
            {xArticle.coverImageUrl && (
              <figure className="story-photo-figure">
                <img src={xArticle.coverImageUrl} alt={`${xArticle.title} cover`} />
                <figcaption>{xArticle.title}</figcaption>
              </figure>
            )}
            {xArticle.paragraphs.map((paragraph, index) => {
              const stopIndex = paragraphStopIndex(paragraph, stops, xArticle.places);
              const inlineIndex = xArticle.inlineImageUrls.findIndex((_, imageIndex) => {
                const slot = Math.round(((imageIndex + 1) / (xArticle.inlineImageUrls.length + 1)) * (xArticle.paragraphs.length - 1));
                return slot === index;
              });
              const inline = inlineIndex >= 0 ? xArticle.inlineImageUrls[inlineIndex] : "";
              return (
                <section
                  key={`${index}-${paragraph.slice(0, 24)}`}
                  className="article-stop"
                  {...(stopIndex >= 0 ? { "data-stop": stopIndex, "data-story-anchor": stopIndex } : {})}
                >
                  <p>{paragraph}</p>
                  {inline && (
                    <figure className="story-photo-figure">
                      <img src={inline} alt={`${xArticle.title} photo`} />
                    </figure>
                  )}
                </section>
              );
            })}
          </article>
        )}
        {article && readerTab === "story" && (
          <article className="substack-article">
            {article.subtitle && !article.text.startsWith(article.subtitle.slice(0, 40)) && <p className="storymap-intro">{article.subtitle}</p>}
            <div ref={articleHostRef} />
          </article>
        )}
        {!article && !isBookItem(item) && !xArticle && intro.map((paragraph) => <p key={paragraph} className="storymap-intro">{paragraph}</p>)}
        {isBookItem(item) && item.excerpt && <p className="storymap-intro">{item.excerpt}</p>}
        <nav className="storymap-jumps" aria-label="Story stops">
          {stops.map((stop, index) => (
            <button key={`${stop.name}-${index}`} type="button" className={index === active ? "active" : ""} onClick={() => jumpTo(index)}>
              {index + 1}. {stop.name}
            </button>
          ))}
        </nav>
        {!article && isBookItem(item) && book?.chapters.length ? book.chapters.map((chapter, index) => {
          const stop = stops[chapter.stopIndex] ?? stops[0];
          const photo = index === 0 || book.chapters[index - 1]?.stopIndex !== chapter.stopIndex
            ? photos.find((entry) => stop && entry.lat !== null && entry.lng !== null && Math.abs(entry.lat - stop.lat) < 0.0002 && Math.abs(entry.lng - stop.lng) < 0.0002)
            : undefined;
          return (
            <section key={`${chapter.title}-${index}`} className={`story-stop ${chapter.stopIndex === active ? "is-active" : ""}`} data-stop={chapter.stopIndex} data-story-anchor={chapter.stopIndex}>
              <p className="help">Chapter {index + 1} of {book.chapters.length}</p>
              <h2>{chapter.title}</h2>
              {stop && <p className="help">{stop.name}</p>}
              {photo && (
                <figure className="story-photo-figure">
                  <img src={photo.url} alt={photo.alt || photo.caption || chapter.title} />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              )}
              {chapter.excerpt.split(/\n\n+/).map((paragraph, paragraphIndex) => <p key={`${index}-${paragraphIndex}`}>{paragraph}</p>)}
              {stop && <button type="button" onClick={() => jumpTo(chapter.stopIndex)}>Show this stop on the map</button>}
            </section>
          );
        }) : !article && !xArticle && stops.map((stop, index) => {
          const chapter = book?.chapters.find((entry) => entry.stopIndex === index);
          const photo = photos.find((entry) => entry.lat !== null && entry.lng !== null && Math.abs(entry.lat - stop.lat) < 0.0002 && Math.abs(entry.lng - stop.lng) < 0.0002);
          return (
            <section key={`${stop.name}-${index}`} className={`story-stop ${index === active ? "is-active" : ""}`} data-stop={index} data-story-anchor={index}>
              <p className="help">{isBookItem(item) ? `Chapter stop ${index + 1} of ${stops.length}` : `Stop ${index + 1} of ${stops.length}`}</p>
              <h2>{chapter?.title || stop.name}</h2>
              {isBookItem(item) && <p className="help">{stop.name}</p>}
              {photo && (
                <figure className="story-photo-figure">
                  <img src={photo.url} alt={photo.alt || photo.caption || stop.name} />
                  <figcaption>{photo.caption}</figcaption>
                </figure>
              )}
              <p>{chapter?.excerpt || stop.snippet || item.description}</p>
              {stop.note && stop.note !== stop.snippet && <p className="help">{stop.note}</p>}
              {stop.confidence && <p className="help">Location confidence: {stop.confidence}</p>}
              <button type="button" onClick={() => jumpTo(index)}>Show this stop on the map</button>
            </section>
          );
        })}
        {(item.source_url || item.gutenberg_url) && (
          <p>
            <a href={item.gutenberg_url || item.source_url || "#"} target="_blank" rel="noreferrer">Original source ↗</a>
          </p>
        )}
        <p className="storymap-credit">Historical Earth Archive · From Street Corners to Deep Sky · LTK GIS Consulting</p>
      </div>
      {askPill && readerTab === "story" && (
        <button
          type="button"
          className="ask-grok-pill"
          style={{ top: askPill.top, left: askPill.left }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => askGrokAbout(askPill.text)}
        >
          <GrokMark />
          Ask Grok
        </button>
      )}
      <div className="storymap-map-pane">
        <div className="storymap-map" ref={mapNode} />
        <button type="button" className="storymap-overview" onClick={showOverview}>Overview</button>
        {overview && (
          <button type="button" className="storymap-follow" onClick={() => { setOverview(false); setActivePhoto(null); }}>Follow path</button>
        )}
      </div>
    </main>
  );
});
