"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaItem, RelatedPlace } from "@/lib/types";
import { HTMC_ERAS, LIDAR_FUNCTIONS, STARTER_SANBORN, type LidarFunction } from "@/lib/historic-maps";
import { jpegPdf, sheetPixels, type SheetOrientation, type SheetSize } from "@/lib/map-sheet";
import { STORY_TOURS, type StoryTour } from "@/lib/tours";

export function ThenNowSlider({ thenSrc, nowSrc, thenLabel, nowLabel }: { thenSrc: string; nowSrc: string; thenLabel: string; nowLabel: string }) {
  const [split, setSplit] = useState(50);
  return (
    <div className="then-now">
      <div className="then-now-stage">
        <img src={nowSrc} alt={nowLabel} />
        <img src={thenSrc} alt={thenLabel} style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <input aria-label="Then and now slider" type="range" min={0} max={100} value={split} onChange={(event) => setSplit(Number(event.target.value))} />
      </div>
      <p className="help">{thenLabel} · {nowLabel}</p>
    </div>
  );
}

export function SongPlayer({ item, onCue }: { item: MediaItem; onCue: (cue: { lat: number; lng: number; label: string }) => void }) {
  const host = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState("");
  useEffect(() => {
    if (!item.youtube_id || !host.current) return;
    const node = host.current;
    node.innerHTML = "";
    const mount = document.createElement("div");
    node.appendChild(mount);
    let player: { getCurrentTime?: () => number; destroy?: () => void } | null = null;
    let timer = 0;
    const start = () => {
      const YT = (window as unknown as { YT?: { Player: new (el: HTMLElement, opts: unknown) => typeof player } }).YT;
      if (!YT?.Player) return;
      player = new YT.Player(mount, {
        videoId: item.youtube_id,
        playerVars: { start: item.youtube_start ?? 0, rel: 0 },
        events: {
          onReady: () => {
            timer = window.setInterval(() => {
              const time = player?.getCurrentTime?.() ?? 0;
              const cue = [...item.place_cues].reverse().find((entry) => time >= entry.at);
              if (!cue) return;
              setActive(`${formatCue(cue.at)} — ${cue.label}`);
              onCue(cue);
            }, 900);
          },
        },
      });
    };
    const existing = document.querySelector("script[data-youtube-api]");
    if ((window as unknown as { YT?: { Player?: unknown } }).YT?.Player) start();
    else {
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.dataset.youtubeApi = "1";
        document.body.appendChild(script);
      }
      const previous = (window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady;
      (window as unknown as { onYouTubeIframeAPIReady?: () => void }).onYouTubeIframeAPIReady = () => {
        previous?.();
        start();
      };
    }
    return () => {
      window.clearInterval(timer);
      player?.destroy?.();
      node.innerHTML = "";
    };
  }, [item, onCue]);
  if (!item.youtube_id) return null;
  return (
    <div className="song-player">
      <div ref={host} />
      <ul className="place-list">
        {item.place_cues.map((cue) => (
          <li key={`${cue.at}-${cue.label}`}>
            <button type="button" className="ghost" onClick={() => onCue(cue)}>{formatCue(cue.at)} — {cue.label}</button>
          </li>
        ))}
      </ul>
      {active && <p className="help">Now at {active}</p>}
    </div>
  );
}

function formatCue(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function CultureDrawer({
  items,
  onOpen,
  onSongsMode,
}: {
  items: MediaItem[];
  onOpen: (item: MediaItem) => void;
  onSongsMode: () => void;
}) {
  const groups = [
    ["song", "Places in Songs"],
    ["screen", "Classic TV, Film & Cartoons"],
    ["novel", "Classic Novels"],
  ] as const;
  return (
    <div className="pass4-panel">
      <h2>Culture & Media</h2>
      <p className="help">Songs use official YouTube embeds and short place cues. Novels link to Project Gutenberg. No audio files or full lyrics are stored here.</p>
      <button type="button" className="primary" onClick={onSongsMode}>Play The Songs that Made You</button>
      {groups.map(([kind, label]) => (
        <div key={kind}>
          <h3>{label}</h3>
          <ul className="place-list">
            {items.filter((item) => item.culture_kind === kind).map((item) => (
              <li key={item.id}>
                <button type="button" className="ghost" onClick={() => onOpen(item)}>{item.title} · {item.capture_year}</button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function SupplyStepper({
  items,
  index,
  onIndex,
}: {
  items: MediaItem[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const current = items[index];
  if (!current) return null;
  return (
    <div className="pass4-panel supply-stepper">
      <h2>Where Things Are Made</h2>
      <p className="help">{current.title}. Arcs run from illustrative supplier nodes to the assembly plants.</p>
      <div className="row">
        <button type="button" onClick={() => onIndex(Math.max(0, index - 1))} disabled={index === 0}>Prev</button>
        <button type="button" className="primary" onClick={() => onIndex(Math.min(items.length - 1, index + 1))}>
          {index === 0 ? "Step through 1957 Chevy → 2010 Chevy → Cybertruck" : index === 1 ? "Next: Cybertruck" : "Cybertruck"}
        </button>
      </div>
      <p className="help">Step {index + 1} of {items.length}</p>
      <ul className="place-list">
        {[...(current.supply?.parts ?? []), ...(current.supply?.assembly ?? [])].map((node) => (
          <li key={node.name}>{node.name} · {node.role}{node.illustrative ? " · illustrative" : ""}</li>
        ))}
      </ul>
    </div>
  );
}

export function HistoricPanel({
  htmcOn,
  htmcYear,
  htmcOpacity,
  ohmOn,
  ohmYear,
  iiifUrl,
  iiifOpacity,
  lidarOn,
  lidarFunction,
  lidarOpacity,
  lidarSwipe,
  onHtmcOn,
  onHtmcYear,
  onHtmcOpacity,
  onOhmOn,
  onOhmYear,
  onIiifUrl,
  onIiifOpacity,
  onLidarOn,
  onLidarFunction,
  onLidarOpacity,
  onLidarSwipe,
  onClose,
}: {
  htmcOn: boolean;
  htmcYear: number;
  htmcOpacity: number;
  ohmOn: boolean;
  ohmYear: number;
  iiifUrl: string;
  iiifOpacity: number;
  onHtmcOn: (value: boolean) => void;
  onHtmcYear: (value: number) => void;
  onHtmcOpacity: (value: number) => void;
  onOhmOn: (value: boolean) => void;
  onOhmYear: (value: number) => void;
  onIiifUrl: (value: string) => void;
  onIiifOpacity: (value: number) => void;
  lidarOn: boolean;
  lidarFunction: LidarFunction;
  lidarOpacity: number;
  lidarSwipe: boolean;
  onLidarOn: (value: boolean) => void;
  onLidarFunction: (value: LidarFunction) => void;
  onLidarOpacity: (value: number) => void;
  onLidarSwipe: (value: boolean) => void;
  onClose: () => void;
}) {
  return (
    <div className="pass4-panel">
      <button type="button" className="ghost panel-close" onClick={onClose}>Close</button>
      <h2>Historic maps</h2>
      <h3>USGS 3DEP LiDAR</h3>
      <label className="help"><input type="checkbox" checked={lidarOn} onChange={(event) => onLidarOn(event.target.checked)} /> Bare-earth LiDAR overlay</label>
      <label>Raster function
        <select value={lidarFunction} onChange={(event) => onLidarFunction(event.target.value as LidarFunction)}>
          {LIDAR_FUNCTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      </label>
      <label>LiDAR opacity <input type="range" min={0.15} max={1} step={0.05} value={lidarOpacity} onChange={(event) => onLidarOpacity(Number(event.target.value))} /></label>
      <label className="help"><input type="checkbox" checked={lidarSwipe} onChange={(event) => onLidarSwipe(event.target.checked)} disabled={!lidarOn} /> Aerial ↔ LiDAR Swipe</label>
      <p className="help">USGS National Map 3DEP Bare-Earth LiDAR, public domain. Multi-directional hillshade is the default for roads, rail grades, foundations, and earthworks under trees.</p>
      <label className="help"><input type="checkbox" checked={htmcOn} onChange={(event) => onHtmcOn(event.target.checked)} /> USGS Historical Topographic Maps, 1884–2006</label>
      <label>Era
        <select value={htmcYear} onChange={(event) => onHtmcYear(Number(event.target.value))}>
          {HTMC_ERAS.map((era) => <option key={era.id} value={era.year}>{era.label}</option>)}
        </select>
      </label>
      <label>HTMC opacity <input type="range" min={0.15} max={1} step={0.05} value={htmcOpacity} onChange={(event) => onHtmcOpacity(Number(event.target.value))} /></label>
      <label className="help"><input type="checkbox" checked={ohmOn} onChange={(event) => onOhmOn(event.target.checked)} /> OpenHistoricalMap, filtered by year</label>
      <label>OHM year <input type="number" min={-3000} max={2026} value={ohmYear} onChange={(event) => onOhmYear(Number(event.target.value))} /></label>
      <label>Allmaps / IIIF georeference annotation URL
        <input value={iiifUrl} onChange={(event) => onIiifUrl(event.target.value)} placeholder="https://annotations.allmaps.org/…" />
      </label>
      <button type="button" onClick={() => onIiifUrl(STARTER_SANBORN)}>Load starter Sanborn overlay</button>
      <label>Historic overlay opacity <input type="range" min={0.15} max={1} step={0.05} value={iiifOpacity} onChange={(event) => onIiifOpacity(Number(event.target.value))} /></label>
      <p className="help">The starter overlay is a Library of Congress Sanborn sheet set for Manhattan, 1923, georeferenced by mapsnap. Placement can be approximate. Paste an Allmaps annotation for other Sanborn, Library of Congress, or David Rumsey maps.</p>
    </div>
  );
}

export function TourPlayer({
  tour,
  stopIndex,
  playing,
  onStop,
  onPlaying,
  onClose,
}: {
  tour: StoryTour;
  stopIndex: number;
  playing: boolean;
  onStop: (index: number) => void;
  onPlaying: (value: boolean) => void;
  onClose: () => void;
}) {
  const stop = tour.stops[stopIndex];
  return (
    <div className="pass4-panel tour-player">
      <h2>{tour.title}</h2>
      <p><strong>{stop?.title}</strong></p>
      <p className="help">{stop?.caption}</p>
      <div className="row">
        <button type="button" onClick={() => onStop(Math.max(0, stopIndex - 1))}>Prev</button>
        <button type="button" className="primary" onClick={() => onPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
        <button type="button" onClick={() => onStop(Math.min(tour.stops.length - 1, stopIndex + 1))}>Next</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function TourPicker({ onPick }: { onPick: (tour: StoryTour) => void }) {
  return (
    <div className="pass4-panel">
      <h2>3D Flythrough Story Tours</h2>
      {STORY_TOURS.map((tour) => (
        <button key={tour.id} type="button" className="ghost" onClick={() => onPick(tour)}>Play 3D Tour · {tour.title}</button>
      ))}
    </div>
  );
}

export function ShareModal({ link, embed, onClose }: { link: string; embed: string; onClose: () => void }) {
  const [copied, setCopied] = useState("");
  async function copy(label: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(label);
  }
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <button className="ghost modal-close" onClick={onClose}>Close</button>
        <h2>Share / Embed</h2>
        <p className="help">This link keeps the current center, zoom, pitch, bearing, year, world, item, and layers.</p>
        <pre className="prompt">{link}</pre>
        <button type="button" className="primary" onClick={() => copy("link", link)}>{copied === "link" ? "Copied" : "Copy Exact-Angle Link"}</button>
        <pre className="prompt">{embed}</pre>
        <button type="button" onClick={() => copy("embed", embed)}>{copied === "embed" ? "Copied" : "Copy iframe Embed Code"}</button>
      </div>
    </div>
  );
}

export function PrintModal({
  title,
  subtitle,
  legend,
  meta,
  onClose,
}: {
  title: string;
  subtitle: string;
  legend: string[];
  meta: string;
  onClose: () => void;
}) {
  const [sheetTitle, setSheetTitle] = useState(title);
  const [sheetSubtitle, setSheetSubtitle] = useState(subtitle);
  const [size, setSize] = useState<SheetSize>("letter");
  const [orientation, setOrientation] = useState<SheetOrientation>("landscape");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);

  async function build() {
    setBusy(true);
    try {
      const canvas = document.querySelector(".maplibregl-canvas") as HTMLCanvasElement | null;
      if (!canvas) throw new Error("Map canvas is not ready.");
      const { width, height, dpi } = sheetPixels(size, orientation);
      const sheet = document.createElement("canvas");
      sheet.width = width;
      sheet.height = height;
      const ctx = sheet.getContext("2d");
      if (!ctx) throw new Error("Could not draw the sheet.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#111111";
      ctx.font = "600 28px Palatino, serif";
      ctx.fillText(sheetTitle, 36, 48);
      ctx.font = "16px sans-serif";
      ctx.fillText(sheetSubtitle, 36, 74);
      const mapTop = 92;
      const legendLines = legend.slice(0, 6);
      const footer = 36 + Math.ceil(legendLines.length / 3) * 18 + 40;
      const mapHeight = height - mapTop - footer;
      ctx.drawImage(canvas, 36, mapTop, width - 72, mapHeight);
      ctx.strokeStyle = "#111111";
      ctx.strokeRect(36, mapTop, width - 72, mapHeight);
      ctx.beginPath();
      ctx.moveTo(width - 70, mapTop + 46);
      ctx.lineTo(width - 70, mapTop + 16);
      ctx.stroke();
      ctx.fillText("N", width - 78, mapTop + 64);
      ctx.fillRect(52, mapTop + mapHeight - 28, 90, 6);
      ctx.fillText("scale bar", 52, mapTop + mapHeight - 36);
      ctx.font = "13px sans-serif";
      legendLines.forEach((line, index) => {
        const col = index % 3;
        const row = Math.floor(index / 3);
        ctx.fillText(line, 36 + col * Math.floor((width - 72) / 3), mapTop + mapHeight + 22 + row * 18);
      });
      ctx.fillText(meta, 36, height - 40);
      ctx.fillText("Historical Earth Archive · LTK GIS Consulting", 36, height - 20);
      const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, "image/jpeg", 0.92));
      if (!blob) throw new Error("Could not encode the sheet.");
      const jpeg = new Uint8Array(await blob.arrayBuffer());
      const pdf = jpegPdf(jpeg, width, height, dpi, sheetTitle);
      const url = URL.createObjectURL(pdf);
      setPreview(url);
      const link = document.createElement("a");
      link.href = url;
      link.download = `historical-earth-archive-${size}-${orientation}.pdf`;
      link.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal wide" onClick={(event) => event.stopPropagation()}>
        <button className="ghost modal-close" onClick={onClose}>Close</button>
        <h2>Print / Export Cartographic PDF</h2>
        <div className="field"><label>Title</label><input value={sheetTitle} onChange={(event) => setSheetTitle(event.target.value)} /></div>
        <div className="field"><label>Subtitle</label><input value={sheetSubtitle} onChange={(event) => setSheetSubtitle(event.target.value)} /></div>
        <div className="row">
          <select value={size} onChange={(event) => setSize(event.target.value as SheetSize)}>
            <option value="letter">Letter 8.5×11</option>
            <option value="tabloid">Tabloid 11×17</option>
          </select>
          <select value={orientation} onChange={(event) => setOrientation(event.target.value as SheetOrientation)}>
            <option value="landscape">Landscape</option>
            <option value="portrait">Portrait</option>
          </select>
          <button type="button" className="primary" onClick={() => void build()} disabled={busy}>{busy ? "Building…" : "Download PDF"}</button>
        </div>
        {preview && <p className="help">PDF ready. The sheet includes the live map, title, north arrow, scale bar, legend, and black-and-white attribution.</p>}
      </div>
    </div>
  );
}

export function confidenceLabel(place: RelatedPlace) {
  if (place.confidence === "needs-check") return "needs-check";
  if (place.confidence === "high") return "high";
  if (place.confidence === "medium") return "medium";
  return "";
}
