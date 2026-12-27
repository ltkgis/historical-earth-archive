"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { MediaItem } from "@/lib/types";
import { isArticleStory, isBookItem, isStoryMapItem, isSubstackStory, storyReadLabel } from "@/lib/stories";
import { RASTER_LAYER_LABELS, VECTOR_LAYERS, VECTOR_LEGEND, VECTOR_SWATCH, type VectorLayerId } from "@/lib/vector-layers";
import { EVENT_COLORS, EVENT_KEY_LABELS, downloadIcs, eventCoversDay, eventOverlapsMonth, formatAgendaDate, formatEventSpan, isLongEvent, type CommunityEvent } from "@/lib/events";
import { DEFAULT_CATEGORIES, emptyPayload, type CustomMapPayload, type MapMode } from "@/lib/custom-maps";
import stateStats from "@/lib/state-stats.json";
import { readJpegExif } from "@/lib/exif";
import { MORE_WORLDS, PRIMARY_WORLDS, type WorldId } from "@/lib/worlds";
import { SourceBadge } from "./SourceBadge";
import { MatterportMark, PhotoMark, SubstackMark, VideoMark, XMark } from "./BrandPills";
import { VerifyPlaces, type DraftPlace } from "./VerifyPlaces";
import type { SubstackArticle } from "@/lib/substack";

const UPLOAD_KINDS = [
  { id: "photo", label: "Photo", hint: "JPEG, PNG, or WebP with a map pin", Mark: PhotoMark },
  { id: "video", label: "Video", hint: "A short film clip pinned to a place", Mark: VideoMark },
  { id: "story", label: "X Story / Article", hint: "A written story or X article", Mark: XMark },
  { id: "substack", label: "Substack Story", hint: "Import a public Substack post", Mark: SubstackMark },
  { id: "matterport", label: "Matterport 3D Walkthrough", hint: "A my.matterport.com space link", Mark: MatterportMark },
] as const;

const WORLD_ORDER: WorldId[] = ["earth", "moon", "mars", "venus", "ceres", "vesta", "europa", "titan", "bennu", "ryugu", "sky"];

export function CascadeActions({
  phone,
  onBack,
  onShowOnMap,
  showLabel = "Show on Map",
}: {
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
  showLabel?: string;
}) {
  return (
    <div className="cascade-actions">
      {phone && onBack && <button type="button" onClick={onBack}>Back</button>}
      <button type="button" className="primary" onClick={onShowOnMap}>{showLabel}</button>
    </div>
  );
}

export function SongExplorer({
  songs,
  selectedId,
  phone,
  onSelect,
  onBack,
  onShowOnMap,
}: {
  songs: MediaItem[];
  selectedId: string | null;
  phone?: boolean;
  onSelect: (item: MediaItem) => void;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  return (
    <section className="mode-panel cascade-col-2 panel-songs">
      <h2>Songs & locations</h2>
      <p className="help">Pick a song to preview its lyric stops, then Show on Map.</p>
      <ul className="mode-list">
        {songs.map((song) => (
          <li key={song.id}>
            <button type="button" className={selectedId === song.id ? "active" : ""} onClick={() => onSelect(song)}><SourceBadge kind="youtube" /> {song.title}</button>
          </li>
        ))}
      </ul>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
}

export function SongPreview({
  song,
  phone,
  onCue,
  onFullSong,
  onBack,
  onShowOnMap,
}: {
  song: MediaItem;
  phone?: boolean;
  onCue: (item: MediaItem, cue: MediaItem["place_cues"][number]) => void;
  onFullSong: () => void;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  return (
    <section className="mode-panel cascade-col-3 panel-songs panel-song-preview">
      <h2>{song.title}</h2>
      <p className="help">Choose a lyric stop, or open the full live map on this song.</p>
      <button type="button" className="primary" onClick={onFullSong}>Play Full Song</button>
      <ul className="mode-list">
        {song.place_cues.map((cue) => (
          <li key={`${cue.at}-${cue.label}`}>
            <button type="button" className="ghost" onClick={() => onCue(song, cue)}>{cue.label}</button>
          </li>
        ))}
      </ul>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} showLabel="Go to Map" />
    </section>
  );
}

export function StoriesShelf({
  items,
  selectedId,
  phone,
  onSelect,
  onBack,
  onShowOnMap,
}: {
  items: MediaItem[];
  selectedId: string | null;
  phone?: boolean;
  onSelect: (item: MediaItem) => void;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  const stories = items.filter((item) => (isSubstackStory(item) || isArticleStory(item) || item.media_type === "story" || item.culture_kind === "story") && !isBookItem(item));
  return (
    <section className="mode-panel cascade-col-2 panel-stories">
      <h2>Read Current Stories</h2>
      <p className="help">Substack, X Articles, and current stories. Classic books live in Songs, Books & Movies.</p>
      <ul className="mode-list">
        {stories.map((item) => (
          <li key={item.id} className={`story-card ${isSubstackStory(item) ? "substack" : isArticleStory(item) ? "x-article" : isBookItem(item) ? "book" : ""}`}>
            <button type="button" className={selectedId === item.id ? "active" : ""} onClick={() => {
              if (isStoryMapItem(item)) window.location.href = `/stories/${encodeURIComponent(item.id)}`;
              else onSelect(item);
            }}>
              <strong>{item.title}</strong>
            </button>
            {isSubstackStory(item) ? <SourceBadge kind="substack" /> : isArticleStory(item) ? <SourceBadge kind="x" /> : isBookItem(item) ? <SourceBadge kind="book" /> : <span className="help">Story</span>}
            {isStoryMapItem(item) && <a className="story-read" href={`/stories/${encodeURIComponent(item.id)}`}>{storyReadLabel(item)}</a>}
          </li>
        ))}
      </ul>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
}

export function StoryPreview({
  item,
  phone,
  onBack,
  onShowOnMap,
}: {
  item: MediaItem;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  return (
    <section className={`mode-panel cascade-col-3 panel-stories story-card ${isSubstackStory(item) ? "substack" : isArticleStory(item) ? "x-article" : isBookItem(item) ? "book" : ""}`}>
      <h2>{item.title}</h2>
      {isSubstackStory(item) ? <SourceBadge kind="substack" /> : isArticleStory(item) ? <SourceBadge kind="x" /> : isBookItem(item) ? <SourceBadge kind="book" /> : <span className="help">Story</span>}
      {item.excerpt && <p>{item.excerpt}</p>}
      {item.date_label && <p className="help">{item.date_label}</p>}
      {isStoryMapItem(item) ? <a className="story-read" href={`/stories/${encodeURIComponent(item.id)}`}>{storyReadLabel(item)}</a> : null}
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} showLabel="Go to Map" />
    </section>
  );
}

function LayerTocRow({
  checked,
  disabled,
  onToggle,
  swatch,
  label,
  kind,
  legend,
  error,
}: {
  checked: boolean;
  disabled?: boolean;
  onToggle?: () => void;
  swatch: string;
  label: string;
  kind: "raster" | "vector";
  legend: string;
  error?: string;
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  return (
    <div className="layer-toc">
      <div className="layer-row">
        <input type="checkbox" checked={checked} disabled={disabled} onChange={() => onToggle?.()} aria-label={label} />
        <span className={`layer-swatch ${swatch}`} aria-hidden="true" />
        <span className="layer-name">{label}</span>
        <span className={`badge ${kind}`}>{kind === "raster" ? "RASTER" : "VECTOR"}</span>
        <button type="button" className="layer-info" aria-expanded={infoOpen} aria-label={`${label} legend`} onClick={() => setInfoOpen((value) => !value)}>i</button>
      </div>
      {(checked || infoOpen) && <p className="layer-legend">{legend}</p>}
      {error && <p className="help">{error}</p>}
    </div>
  );
}

export const LayerManager = memo(function LayerManager({
  filter,
  onFilter,
  vectors,
  onToggleVector,
  errors,
  ohmOn,
  onOhm,
  rasters,
  onToggleRaster,
  phone,
  onBack,
  onShowOnMap,
  lidarOn,
  lidarOpacity,
  onLidarOpacity,
  roadsNote,
  droneOn,
  onToggleDrone,
  droneFilters,
  onDroneFilters,
  droneOptions,
  droneCount,
  onZoomDroneSelection,
  mmeOn,
  onToggleMme,
  mmeCount,
  orthomosaics,
  loadingLayers,
  activeLayerCount,
  onClearLayers,
}: {
  filter: "all" | "raster" | "vector";
  onFilter: (value: "all" | "raster" | "vector") => void;
  vectors: VectorLayerId[];
  onToggleVector: (id: VectorLayerId) => void;
  errors: Record<string, string>;
  ohmOn: boolean;
  onOhm: (value: boolean) => void;
  rasters: Record<string, boolean>;
  onToggleRaster: (id: string) => void;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
  lidarOn?: boolean;
  lidarOpacity?: number;
  onLidarOpacity?: (value: number) => void;
  roadsNote?: string;
  droneOn?: boolean;
  onToggleDrone?: () => void;
  droneFilters?: { region: string; year: string; drone: string };
  onDroneFilters?: (next: { region: string; year: string; drone: string }) => void;
  droneOptions?: { regions: string[]; years: string[]; drones: string[] };
  droneCount?: number;
  onZoomDroneSelection?: () => void;
  mmeOn?: boolean;
  onToggleMme?: () => void;
  mmeCount?: number;
  orthomosaics?: ReactNode;
  loadingLayers?: string[];
  activeLayerCount?: number;
  onClearLayers?: () => void;
}) {
  return (
    <section className="mode-panel cascade-col-2 panel-gis">
      <h2>Raster vs Vector</h2>
      {(activeLayerCount ?? 0) >= 2 && onClearLayers && (
        <button type="button" className="clear-layers" onClick={onClearLayers}>Clear layers ({activeLayerCount})</button>
      )}
      <details className="raster-analogy">
        <summary>What’s Raster vs Vector? (The Italian Restaurant Analogy)</summary>
        <p>Plates are Rasters (the continuous grid/surface underneath), and Pasta is Vector — a single piece of spaghetti can be a point (a cut dot/meatball), a line (a strand of spaghetti), or looped around to form a polygon!</p>
      </details>
      {roadsNote && <p className="help roads-view">{roadsNote}</p>}
      {lidarOn && onLidarOpacity && (
        <label className="help">LiDAR opacity
          <input type="range" min={0.15} max={0.9} step={0.05} value={lidarOpacity ?? 0.5} onChange={(event) => onLidarOpacity(Number(event.target.value))} />
        </label>
      )}
      <div className="chip-row">
        {(["all", "raster", "vector"] as const).map((value) => (
          <button key={value} type="button" className={`chip ${filter === value ? "on" : ""}`} onClick={() => onFilter(value)}>{value === "all" ? "All" : value === "raster" ? "Raster" : "Vector"}</button>
        ))}
      </div>
      {filter !== "vector" && RASTER_LAYER_LABELS.map((layer) => (
        <LayerTocRow
          key={layer.id}
          checked={layer.id === "basemap" ? true : Boolean(rasters[layer.id])}
          disabled={layer.id === "basemap"}
          onToggle={() => onToggleRaster(layer.id)}
          swatch={layer.swatch}
          label={layer.label}
          kind="raster"
          legend={layer.legend}
        />
      ))}
      {filter !== "raster" && VECTOR_LAYERS.map((layer) => (
        <LayerTocRow
          key={layer.id}
          checked={layer.id === "ohm-timeline" ? ohmOn : vectors.includes(layer.id)}
          onToggle={() => layer.id === "ohm-timeline" ? onOhm(!ohmOn) : onToggleVector(layer.id)}
          swatch={VECTOR_SWATCH[layer.id]}
          label={layer.label}
          kind="vector"
          legend={VECTOR_LEGEND[layer.id]}
          error={loadingLayers?.includes(layer.id) ? "Loading…" : errors[layer.id]}
        />
      ))}
      {onToggleDrone && (
        <div className="drone-controls">
          <LayerTocRow
            checked={Boolean(droneOn)}
            onToggle={onToggleDrone}
            swatch="line"
            label="Drone Flights (2016–2021 · 587)"
            kind="vector"
            legend="Takeoff clusters and flight tracks · LTK GIS Consulting — AirData UAV Flight Archive"
          />
          {droneOn && droneFilters && onDroneFilters && droneOptions && (
            <>
              <div className="drone-summary">
                <p className="help">{droneCount ?? 0} flights in the current filters and timeline</p>
                {onZoomDroneSelection && (
                  <button type="button" onClick={onZoomDroneSelection} disabled={!droneCount}>Zoom to selection</button>
                )}
              </div>
              <label>Region
                <select value={droneFilters.region} onChange={(event) => onDroneFilters({ ...droneFilters, region: event.target.value })}>
                  <option value="">All regions</option>
                  {droneOptions.regions.map((region) => <option key={region}>{region}</option>)}
                </select>
              </label>
              <label>Year
                <select value={droneFilters.year} onChange={(event) => onDroneFilters({ ...droneFilters, year: event.target.value })}>
                  <option value="">All years</option>
                  {droneOptions.years.map((year) => <option key={year}>{year}</option>)}
                </select>
              </label>
              <label>Drone
                <select value={droneFilters.drone} onChange={(event) => onDroneFilters({ ...droneFilters, drone: event.target.value })}>
                  <option value="">All drones</option>
                  {droneOptions.drones.map((drone) => <option key={drone}>{drone}</option>)}
                </select>
              </label>
            </>
          )}
        </div>
      )}
      {onToggleMme && (
        <div className="drone-controls">
          <LayerTocRow
            checked={Boolean(mmeOn)}
            onToggle={onToggleMme}
            swatch="raster"
            label={`Aerial Orthomosaics (${mmeCount || 64})`}
            kind="raster"
            legend="Maps Made Easy drone orthomosaics. Private review groups stay off until opened."
          />
          {orthomosaics}
        </div>
      )}
      <p className="help">Click a vector feature for its attributes, then View Archive Pins Nearby.</p>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
});

export function WorldsExplorer({
  world,
  phone,
  onWorld,
  onBack,
  onShowOnMap,
}: {
  world: WorldId;
  phone?: boolean;
  onWorld: (world: WorldId) => void;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  const labels = Object.fromEntries([...PRIMARY_WORLDS, ...MORE_WORLDS].map((item) => [item.id, item.label]));
  return (
    <section className="mode-panel cascade-col-2 panel-worlds">
      <h2>Moon, Mars & Deep Sky</h2>
      <p className="help">Earth, then the Moon, Mars, Venus, Ceres, Vesta, Europa, Titan, Bennu, Ryugu, and Sky. Viking panoramas, rover tracks, MOLA hillshade, Apollo traverses, and Milky Way pins stay on the globe.</p>
      <div className="chip-row">
        {WORLD_ORDER.map((id) => (
          <button key={id} type="button" className={`chip ${world === id ? "on" : ""}`} onClick={() => onWorld(id)}>{labels[id] ?? id}</button>
        ))}
      </div>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
}

export function WorldPreview({
  world,
  phone,
  onBack,
  onShowOnMap,
}: {
  world: WorldId;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  const labels = Object.fromEntries([...PRIMARY_WORLDS, ...MORE_WORLDS].map((item) => [item.id, item.label]));
  return (
    <section className="mode-panel cascade-col-3 panel-worlds">
      <h2>{labels[world] ?? world}</h2>
      <p className="help">Open the live globe on this world. Pins, tracks, and panoramas stay on the map.</p>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} showLabel="Go to Map" />
    </section>
  );
}

function EventAgendaRow({ event, onSelect }: { event: CommunityEvent; onSelect: (event: CommunityEvent) => void }) {
  return (
    <li className="event-agenda-row">
      <span className="event-swatch" style={{ background: EVENT_COLORS[event.type] }} aria-hidden="true" />
      <button type="button" className="event-agenda-main" onClick={() => onSelect(event)}>
        <strong>{event.title}</strong>
        <span>{[event.time, event.place].filter(Boolean).join(" · ")}</span>
      </button>
      <button type="button" className="ghost event-ics" onClick={() => downloadIcs(event)}>.ics</button>
    </li>
  );
}

export function EventsCalendar({
  events,
  selectedId,
  view,
  onView,
  onSelect,
  placing,
  onPlace,
  draft,
  onDraft,
  onSave,
  message,
  onClose,
  phone,
  onBack,
  onShowOnMap,
  onSeeOnMap,
}: {
  events: CommunityEvent[];
  selectedId: string | null;
  view: "month" | "list";
  onView: (view: "month" | "list") => void;
  onSelect: (event: CommunityEvent) => void;
  placing: boolean;
  onPlace: () => void;
  draft: { title: string; starts_at: string; category: string; description: string; url: string; venue: string; lat: string; lon: string };
  onDraft: (draft: { title: string; starts_at: string; category: string; description: string; url: string; venue: string; lat: string; lon: string }) => void;
  onSave: () => void;
  message: string;
  onClose: () => void;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
  onSeeOnMap: (event: CommunityEvent) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayDrawerOpen, setDayDrawerOpen] = useState(false);
  const dayCloseTimer = useRef<number | null>(null);
  function closeDayDrawer() {
    setDayDrawerOpen(false);
    if (dayCloseTimer.current) window.clearTimeout(dayCloseTimer.current);
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    dayCloseTimer.current = window.setTimeout(() => setSelectedDay(null), reduce ? 0 : 220);
  }
  function chooseDay(key: string) {
    if (selectedDay === key && dayDrawerOpen) {
      closeDayDrawer();
      return;
    }
    if (dayCloseTimer.current) window.clearTimeout(dayCloseTimer.current);
    setSelectedDay(key);
    if (!dayDrawerOpen) {
      setDayDrawerOpen(false);
      requestAnimationFrame(() => setDayDrawerOpen(true));
    }
  }
  useEffect(() => {
    if (!selectedDay) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDayDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedDay, dayDrawerOpen]);
  useEffect(() => () => {
    if (dayCloseTimer.current) window.clearTimeout(dayCloseTimer.current);
  }, []);
  const [addOpen, setAddOpen] = useState(false);
  const [reopenAdd, setReopenAdd] = useState(false);
  useEffect(() => {
    if (!reopenAdd || !draft.lat || !draft.lon) return;
    setAddOpen(true);
    setReopenAdd(false);
  }, [draft.lat, draft.lon, reopenAdd]);
  const days = useMemo(() => {
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, mon - 1, 1));
    const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    return { start: first.getUTCDay(), count };
  }, [month]);
  const shortEvents = events.filter((event) => !isLongEvent(event));
  const ongoing = events.filter((event) => isLongEvent(event) && eventOverlapsMonth(event, month));
  const horizon = useMemo(() => {
    const end = new Date(`${today}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 21);
    return end.toISOString().slice(0, 10);
  }, [today]);
  const agendaEvents = selectedDay
    ? events.filter((event) => eventCoversDay(event, selectedDay))
    : events.filter((event) => {
        const end = event.end_date || event.date;
        return end >= today && event.date <= horizon;
      });
  const agendaGroups = useMemo(() => {
    const groups = new Map<string, CommunityEvent[]>();
    for (const event of agendaEvents) {
      const key = selectedDay ?? (event.date < today ? today : event.date);
      const list = groups.get(key) ?? [];
      list.push(event);
      groups.set(key, list);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [agendaEvents, selectedDay, today]);

  return (
    <section className="events-drawer cascade-col-2 panel-events">
      <div className="guide-head">
        <h2>Area Events</h2>
        <div className="chip-row">
          <button type="button" className={`chip ${view === "month" ? "on" : ""}`} onClick={() => onView("month")}>Calendar</button>
          <button type="button" className={`chip ${view === "list" ? "on" : ""}`} onClick={() => onView("list")}>List</button>
          <button type="button" className={`chip ${addOpen ? "on" : ""}`} onClick={() => setAddOpen(true)}>+ Add Community Event</button>
          <button type="button" className="chip" onClick={onClose}>Close</button>
        </div>
      </div>
      {view === "month" ? (
        <div className="events-calendar-layout">
          <div className="events-month">
            <div className="events-month-nav">
              <button type="button" onClick={() => setMonth((value) => shiftMonth(value, -1))}>‹</button>
              <strong>{monthLabel(month)}</strong>
              <button type="button" onClick={() => setMonth((value) => shiftMonth(value, 1))}>›</button>
            </div>
            <div className="month-grid events-month-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => <span key={label} className="events-dow">{label}</span>)}
              {Array.from({ length: days.start }).map((_, index) => <span key={`pad-${index}`} />)}
              {Array.from({ length: days.count }).map((_, index) => {
                const day = index + 1;
                const key = `${month}-${String(day).padStart(2, "0")}`;
                const hits = shortEvents.filter((event) => eventCoversDay(event, key));
                const shown = hits.slice(0, 3);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`events-day ${hits.length ? "has-events" : ""} ${selectedDay === key ? "active" : ""}`}
                    onClick={() => chooseDay(key)}
                  >
                    <span className="events-day-num">{day}</span>
                    <span className="events-pills">
                      {shown.map((event) => <i key={event.id} style={{ background: EVENT_COLORS[event.type] }} />)}
                      {hits.length > 3 && <em>+{hits.length - 3}</em>}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="events-key" aria-label="Event color key">
              {EVENT_KEY_LABELS.map((item) => (
                <span
                  key={item.type}
                  className="events-key-pill"
                  style={{
                    borderColor: EVENT_COLORS[item.type],
                    background: `color-mix(in srgb, ${EVENT_COLORS[item.type]} 18%, white)`,
                  }}
                >
                  <i style={{ background: EVENT_COLORS[item.type] }} />
                  {item.label}
                </span>
              ))}
            </div>
            {ongoing.length > 0 && (
              <div className="events-ongoing">
                <h3>Ongoing / Multi-Day Exhibits</h3>
                <ul>
                  {ongoing.map((event) => (
                    <li key={event.id}>
                      <button type="button" onClick={() => onSelect(event)}>
                        <i style={{ background: EVENT_COLORS[event.type] }} />
                        <span>
                          <strong>{event.title}</strong>
                          <em>{formatEventSpan(event)}</em>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      ) : (
        <ul className="events-list">
          {events.map((event) => (
            <li key={event.id}>
              <span className="help">{formatAgendaDate(event.date)}{event.end_date ? ` – ${formatAgendaDate(event.end_date)}` : ""}</span>
              <EventAgendaRow event={event} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}
      {addOpen && typeof document !== "undefined" && createPortal(
        <div className="event-add-backdrop" role="presentation" onClick={() => setAddOpen(false)}>
          <div className="event-add-modal" role="dialog" aria-modal="true" aria-label="Add Community Event" onClick={(event) => event.stopPropagation()}>
            <header>
              <h3>Add Community Event</h3>
              <button type="button" className="ghost" aria-label="Close" onClick={() => setAddOpen(false)}>×</button>
            </header>
            <input placeholder="Title" value={draft.title} onChange={(event) => onDraft({ ...draft, title: event.target.value })} />
            <input type="datetime-local" value={draft.starts_at} onChange={(event) => onDraft({ ...draft, starts_at: event.target.value })} />
            <input placeholder="Venue name" value={draft.venue} onChange={(event) => onDraft({ ...draft, venue: event.target.value })} />
            <input placeholder="Category" value={draft.category} onChange={(event) => onDraft({ ...draft, category: event.target.value })} />
            <textarea placeholder="Description" value={draft.description} onChange={(event) => onDraft({ ...draft, description: event.target.value })} />
            <input placeholder="Optional https URL" value={draft.url} onChange={(event) => onDraft({ ...draft, url: event.target.value })} />
            <button type="button" onClick={() => { setAddOpen(false); setReopenAdd(true); onPlace(); }}>{placing ? "Click the map to place the pin" : "Click map to place pin"}</button>
            <p className="help">{draft.lat && draft.lon ? `${draft.lat}, ${draft.lon}` : "No pin yet"}</p>
            <button type="button" className="primary" onClick={onSave}>Save event</button>
            {message && <p className="help">{message}</p>}
          </div>
        </div>,
        document.body,
      )}
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
      {selectedDay && typeof document !== "undefined" && createPortal(
        <div className={`event-day-dialog event-day-drawer ${dayDrawerOpen ? "is-open" : ""}`} role="dialog" aria-label={`Events on ${formatAgendaDate(selectedDay)}`}>
          <header>
            <h3>{formatAgendaDate(selectedDay)}</h3>
            <button type="button" className="ghost event-day-close" aria-label="Close" onClick={() => closeDayDrawer()}>× Close</button>
          </header>
          {events.filter((event) => eventCoversDay(event, selectedDay)).length === 0 && <p className="help">No events on this date.</p>}
          {events.filter((event) => eventCoversDay(event, selectedDay)).map((event) => {
            const detail = usefulEventDetail(event);
            return (
              <article key={event.id} className="event-day-card">
                <p className="event-day-category">
                  <i style={{ background: EVENT_COLORS[event.type] }} />
                  <span style={{ color: EVENT_COLORS[event.type] }}>{EVENT_KEY_LABELS.find((item) => item.type === event.type)?.label ?? event.type}</span>
                </p>
                <h3>{event.title}</h3>
                <p className="help">{isLongEvent(event) || (event.end_date && event.end_date !== event.date) ? formatEventSpan(event) : [event.time, event.place || event.venue].filter(Boolean).join(" · ")}</p>
                {(isLongEvent(event) || (event.end_date && event.end_date !== event.date)) && (event.place || event.venue) && <p className="help">{event.place || event.venue}</p>}
                {detail && <p>{detail}</p>}
                {event.url && <p><a href={event.url} target="_blank" rel="noreferrer">Source</a></p>}
                <button type="button" className="primary" onClick={() => { setSelectedDay(null); setDayDrawerOpen(false); onSeeOnMap(event); }}>See on Map</button>
              </article>
            );
          })}
        </div>,
        document.body,
      )}
    </section>
  );
}

export function EventPreview({
  event,
  phone,
  onBack,
  onShowOnMap,
}: {
  event: CommunityEvent;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  return (
    <section className="mode-panel cascade-col-3 panel-events">
      <h2>{event.title}</h2>
      <p className="help">{[formatAgendaDate(event.date), event.time, event.place].filter(Boolean).join(" · ")}</p>
      {event.description && <p>{event.description}</p>}
      <button type="button" className="ghost" onClick={() => downloadIcs(event)}>Download .ics</button>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} showLabel="Go to Map" />
    </section>
  );
}

function usefulEventDetail(event: CommunityEvent) {
  const text = event.description?.trim();
  if (!text) return null;
  if (/\b(confirmed|annual-estimated)\b/.test(text) && text.length < 90) return null;
  return text;
}

function shiftMonth(month: string, delta: number) {
  const [year, mon] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

function monthLabel(month: string) {
  const [year, mon] = month.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function MapStudio({
  payload,
  onPayload,
  mode,
  onMode,
  title,
  subtitle,
  credit,
  onTitle,
  onSubtitle,
  onCredit,
  activeCategory,
  onCategory,
  onSave,
  savedId,
  message,
  onExport,
  phone,
  onBack,
  onShowOnMap,
}: {
  payload: CustomMapPayload;
  onPayload: (payload: CustomMapPayload) => void;
  mode: MapMode;
  onMode: (mode: MapMode) => void;
  title: string;
  subtitle: string;
  credit: string;
  onTitle: (value: string) => void;
  onSubtitle: (value: string) => void;
  onCredit: (value: string) => void;
  activeCategory: string;
  onCategory: (value: string) => void;
  onSave: () => void;
  savedId: string | null;
  message: string;
  onExport: () => void;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  const stats = stateStats as { usps: string; name: string; population: number; density: number; medianAge: number; nationalParks: number }[];
  const paintedCount = Object.keys(payload.painted).length;
  const permalink = savedId ? `${window.location.origin}/maps/${savedId}` : "";
  const tweet = savedId ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} — ${permalink}`)}` : "";
  return (
    <section className="mode-panel cascade-col-2 panel-studio">
      <h2>Create My Map</h2>
      <div className="chip-row">
        <button type="button" className={`chip ${mode === "regions" ? "on" : ""}`} onClick={() => onMode("regions")}>Lived / Worked / Visited</button>
        <button type="button" className={`chip ${mode === "pins" ? "on" : ""}`} onClick={() => onMode("pins")}>Pin & Route</button>
        <button type="button" className={`chip ${mode === "choropleth" ? "on" : ""}`} onClick={() => onMode("choropleth")}>Choropleth</button>
      </div>
      <input value={title} onChange={(event) => onTitle(event.target.value)} placeholder="Map title" />
      <input value={subtitle} onChange={(event) => onSubtitle(event.target.value)} placeholder="Subtitle" />
      <input value={credit} onChange={(event) => onCredit(event.target.value)} placeholder="Public credit name" />
      {mode === "regions" && (
        <>
          <div className="chip-row">
            {(["states", "counties", "countries"] as const).map((geo) => (
              <button key={geo} type="button" className={`chip ${payload.geography === geo ? "on" : ""}`} onClick={() => onPayload({ ...payload, geography: geo, painted: {} })}>{geo}</button>
            ))}
          </div>
          <div className="chip-row">
            {payload.categories.map((category) => (
              <button key={category.id} type="button" className={`chip ${activeCategory === category.id ? "on" : ""}`} onClick={() => onCategory(category.id)}>{category.label}</button>
            ))}
          </div>
          <p className="help">{paintedCount} painted · {payload.geography === "states" ? `${paintedCount} / 50 States` : payload.geography === "countries" ? `${paintedCount} Countries` : `${paintedCount} Counties`}</p>
          <button type="button" onClick={() => {
            const label = window.prompt("Custom legend label");
            if (!label) return;
            const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
            onPayload({ ...payload, categories: [...payload.categories, { id, label, color: "#6d4aa8" }] });
            onCategory(id);
          }}>Add custom category</button>
        </>
      )}
      {mode === "pins" && (
        <>
          <p className="help">Click the map to drop a dated pin. {payload.pins.length} pins.</p>
          <label><input type="checkbox" checked={payload.route} onChange={(event) => onPayload({ ...payload, route: event.target.checked })} /> Connect pins with a route</label>
          <ul className="mode-list">
            {payload.pins.map((pin) => <li key={pin.id}>{pin.title} · {pin.date}</li>)}
          </ul>
        </>
      )}
      {mode === "choropleth" && (
        <>
          <select value={payload.preset} onChange={(event) => {
            const preset = event.target.value;
            const citation = preset === "parks" ? "USGS PAD-US national park units, counted by state" : "U.S. Census Bureau, Vintage 2024 estimates and ACS 2023 5-year median age";
            onPayload({ ...payload, preset, citation });
          }}>
            <option value="population">Census population</option>
            <option value="density">Census population density</option>
            <option value="medianAge">Census median age</option>
            <option value="parks">NPS national parks per state</option>
          </select>
          <p className="help">{stats.length} states and districts. {payload.citation}</p>
        </>
      )}
      <button type="button" className="primary" onClick={onSave}>Save map</button>
      <button type="button" onClick={onExport}>Export PNG</button>
      {savedId && (
        <>
          <p><a href={`/maps/${savedId}`}>Open permalink</a></p>
          <a className="primary" href={tweet} target="_blank" rel="noreferrer">Post to X</a>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(permalink); }}>Copy permalink</button>
          <p className="help">Download the PNG, then attach it in the X composer.</p>
        </>
      )}
      {message && <p className="help">{message}</p>}
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
}

export function UploadWizard({
  onClose,
  onPlacing,
  placed,
  stops,
  onStops,
  onSaved,
  phone,
  onBack,
  onShowOnMap,
  onStep,
}: {
  onClose: () => void;
  onPlacing: (placing: boolean) => void;
  placed: { lat: string; lon: string } | null;
  stops: DraftPlace[];
  onStops: (stops: DraftPlace[]) => void;
  onSaved: (message: string) => void;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
  onStep?: (step: number) => void;
}) {
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState<"photo" | "video" | "story" | "matterport" | "substack">("photo");
  const [substackUrl, setSubstackUrl] = useState("");
  const [article, setArticle] = useState<SubstackArticle | null>(null);
  const [finding, setFinding] = useState(false);
  const [photos, setPhotos] = useState<{ url: string; caption: string; alt: string; paragraph: string; lat: number | null; lng: number | null; source: string; keep: boolean }[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [heading, setHeading] = useState("");
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("urban_architecture");
  const [credit, setCredit] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [matterport, setMatterport] = useState("");
  const [attested, setAttested] = useState(false);
  const [note, setNote] = useState("");

  async function onFile(next: File | null) {
    setFile(next);
    if (!next || !next.type.includes("jpeg")) return;
    const fix = readJpegExif(await next.arrayBuffer());
    if (fix.lat !== undefined) setLat(fix.lat.toFixed(6));
    if (fix.lon !== undefined) setLon(fix.lon.toFixed(6));
    if (fix.heading !== undefined) setHeading(String(fix.heading));
    if (fix.date) setDate(fix.date);
    if (fix.lat !== undefined) setNote("EXIF GPS, date, and heading were read from the photo.");
  }

  async function fetchSubstack() {
    setNote("Fetching the public Substack article…");
    const res = await fetch(`/api/substack-article?url=${encodeURIComponent(substackUrl)}`);
    const data = await res.json();
    if (!res.ok || !data.article) {
      setNote(data.error || "Could not fetch that Substack article.");
      return;
    }
    setArticle(data.article as SubstackArticle);
    setTitle(data.article.title || "");
    setCredit(data.article.author || credit);
    setExcerpt(String(data.article.text || "").slice(0, 1200));
    setNote("Article loaded. Auto-Find Locations, then adjust the stops.");
  }

  async function autoFind() {
    setFinding(true);
    setNote("Scanning the article and looking up places…");
    try {
      const res = await fetch("/api/substack-extract-places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: substackUrl, text: article?.text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNote(data.error || "Could not find locations.");
        return;
      }
      onStops((data.places ?? []).map((place: DraftPlace) => ({ ...place, keep: true })));
      setNote(`${(data.places ?? []).length} candidate stops. Uncheck false positives or drag pins on the preview map.`);
      const photoRes = await fetch(`/api/article-photos?url=${encodeURIComponent(substackUrl)}`);
      const photoData = await photoRes.json();
      setPhotos(Array.isArray(photoData.photos) ? photoData.photos : []);
    } finally {
      setFinding(false);
    }
  }

  async function publishSubstack() {
    if (!attested) {
      setNote("Confirm you may share this public article.");
      return;
    }
    const kept = stops.filter((stop) => stop.keep);
    const res = await fetch("/api/substack-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: substackUrl,
        contributor_name: credit,
        rights_attestation: true,
        date_label: date,
        related_places: kept.map(({ name, lat, lng, snippet, confidence }) => ({ name, lat, lng, snippet, confidence })),
        article_photos: photos,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNote(data.error || "Could not publish the StoryMap.");
      return;
    }
    onSaved("Saved to the moderation queue. It appears on the map after approval.");
    onClose();
  }

  async function submit() {
    if (kind === "substack") {
      await publishSubstack();
      return;
    }
    if (!attested) {
      setNote("Check the rights affirmation before publishing.");
      return;
    }
    const body = new FormData();
    body.set("title", title);
    body.set("media_type", kind === "video" ? "film_clip" : kind === "story" ? "story" : "photo");
    body.set("capture_date", date || "2026");
    body.set("date_precision", date ? "day" : "year");
    body.set("lat", placed?.lat || lat);
    body.set("lon", placed?.lon || lon);
    body.set("camera_heading_deg", heading);
    body.set("category", category);
    body.set("contributor_name", credit);
    body.set("license", "cc_by_4_owner");
    body.set("rights_attestation", "true");
    body.set("original_format", "print");
    body.set("alteration_flag", "unedited_scan");
    body.set("world", "earth");
    if (excerpt) body.set("excerpt", excerpt);
    if (matterport) body.set("matterport_url", matterport);
    if (file && kind !== "video") body.set("image", file);
    if (file && kind === "video") body.set("video", file);
    const res = await fetch("/api/contribute", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      setNote(data.error || "Could not submit");
      return;
    }
    onSaved("Saved to the moderation queue. It appears on the map after approval.");
    onClose();
  }

  return (
    <section className="mode-panel cascade-col-2 panel-upload">
      <div className="upload-wizard-head">
        <h2>Upload wizard</h2>
        <p className="help">Step {step} of 4</p>
      </div>
      {step === 1 && (
        <div className="upload-kind-cards">
          {UPLOAD_KINDS.map(({ id, label, hint, Mark }) => (
            <button
              key={id}
              type="button"
              className={`upload-kind upload-kind-${id}${kind === id ? " active" : ""}`}
              aria-pressed={kind === id}
              onClick={() => setKind(id)}
            >
              <span className="upload-kind-icon"><Mark /></span>
              <span className="upload-kind-copy">
                <strong>{label}</strong>
                <span>{hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {step === 2 && (
        <>
          {kind === "substack" ? (
            <>
              <input value={substackUrl} onChange={(event) => setSubstackUrl(event.target.value)} placeholder="https://example.substack.com/p/story-name" />
              <button type="button" className="primary" onClick={() => void fetchSubstack()}>Fetch from Substack</button>
              {article && (
                <div className="substack-preview">
                  <strong>{article.title}</strong>
                  <p className="help">{article.author} · {article.published}</p>
                  <p>{article.text.slice(0, 500)}{article.text.length > 500 ? "…" : ""}</p>
                </div>
              )}
              <button type="button" disabled={!article || finding} onClick={() => void autoFind()}>{finding ? "Finding locations…" : "Auto-Find Locations"}</button>
              {stops.length > 0 && (
                <>
                  <ul className="mode-list">
                    {stops.map((stop, index) => (
                      <li key={`${stop.name}-${index}`}>
                        <label>
                          <input type="checkbox" checked={stop.keep} onChange={() => onStops(stops.map((row, rowIndex) => rowIndex === index ? { ...row, keep: !row.keep } : row))} />
                          {stop.name} · {stop.confidence ?? "medium"}
                        </label>
                        <p className="help">{stop.snippet}</p>
                      </li>
                    ))}
                  </ul>
                  <VerifyPlaces places={stops} onChange={onStops} />
                </>
              )}
              {photos.length > 0 && (
                <ul className="mode-list photo-review">
                  {photos.map((photo, index) => (
                    <li key={photo.url}>
                      <img src={photo.url} alt={photo.alt || photo.caption || "Article photo"} />
                      <label>
                        <input type="checkbox" checked={photo.keep} onChange={() => setPhotos(photos.map((row, rowIndex) => rowIndex === index ? { ...row, keep: !row.keep } : row))} />
                        {photo.caption || photo.alt || "Article photo"} · {photo.source}
                      </label>
                      <p className="help">{photo.lat !== null ? `${photo.lat.toFixed(4)}, ${photo.lng?.toFixed(4)}` : "No pin"} · {photo.paragraph}</p>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" onClick={() => onPlacing(true)}>Click the map to add a stop</button>
            </>
          ) : (
            <label className="upload-drop">Drop or choose a file<input type="file" accept={kind === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp"} onChange={(event) => void onFile(event.target.files?.[0] ?? null)} /></label>
          )}
          {kind === "story" && <textarea value={excerpt} onChange={(event) => setExcerpt(event.target.value)} placeholder="Story text" />}
          {(kind === "matterport" || kind === "photo") && (
            <label className="matterport-optional">
              {kind === "photo" ? "Matterport 3D link (optional)" : "Matterport URL"}
              <input value={matterport} onChange={(event) => setMatterport(event.target.value)} placeholder="https://my.matterport.com/show/?m=… or space id" />
            </label>
          )}
          {kind !== "substack" && <button type="button" onClick={() => onPlacing(true)}>Click map to drop a pin</button>}
          <p className="help">{placed ? `${placed.lat}, ${placed.lon}` : lat && lon ? `${lat}, ${lon}` : "No location yet"}</p>
          {note && <p className="help">{note}</p>}
        </>
      )}
      {step === 3 && (
        <>
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Title" />
          <input value={date} onChange={(event) => setDate(event.target.value)} placeholder="Era or date" />
          <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Category" />
          <input value={credit} onChange={(event) => setCredit(event.target.value)} placeholder="Public credit" />
        </>
      )}
      {step === 4 && (
        <label>
          <input type="checkbox" checked={attested} onChange={(event) => setAttested(event.target.checked)} />
          I have the rights to share this, and the location is safe to publish.
        </label>
      )}
      <div className="row">
        {step > 1 && <button type="button" onClick={() => { const next = step - 1; setStep(next); onStep?.(next); }}>Back</button>}
        {step < 4 && <button type="button" className="primary" onClick={() => { const next = step + 1; setStep(next); onStep?.(next); }}>Next</button>}
        {step === 4 && <button type="button" className="primary" onClick={() => void submit()}>Publish into the archive</button>}
      </div>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} />
    </section>
  );
}

export function UploadPreview({
  step,
  kind,
  placed,
  phone,
  onBack,
  onShowOnMap,
}: {
  step: number;
  kind: string;
  placed: { lat: string; lon: string } | null;
  phone?: boolean;
  onBack?: () => void;
  onShowOnMap: () => void;
}) {
  return (
    <section className="mode-panel cascade-col-3 panel-upload">
      <div className="upload-wizard-head">
        <h2>Upload preview</h2>
        <p className="help">Step {step} of 4 · {kind}</p>
      </div>
      <p className="help">{placed ? `${placed.lat}, ${placed.lon}` : "No map pin yet. Show on Map to drop one."}</p>
      <CascadeActions phone={phone} onBack={onBack} onShowOnMap={onShowOnMap} showLabel="Go to Map" />
    </section>
  );
}

export { DEFAULT_CATEGORIES, emptyPayload };
