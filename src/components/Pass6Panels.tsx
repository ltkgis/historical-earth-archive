"use client";

import { useMemo, useState } from "react";
import type { MediaItem } from "@/lib/types";
import { isArticleStory, isStoryMapItem, isSubstackStory } from "@/lib/stories";
import { RASTER_LAYER_LABELS, VECTOR_LAYERS, type VectorLayerId } from "@/lib/vector-layers";
import { downloadIcs, type CommunityEvent } from "@/lib/events";
import { DEFAULT_CATEGORIES, emptyPayload, type CustomMapPayload, type MapMode } from "@/lib/custom-maps";
import stateStats from "@/lib/state-stats.json";
import { readJpegExif } from "@/lib/exif";
import { MORE_WORLDS, PRIMARY_WORLDS, type WorldId } from "@/lib/worlds";
import { SourceBadge } from "./SourceBadge";

const WORLD_ORDER: WorldId[] = ["earth", "moon", "mars", "venus", "ceres", "vesta", "europa", "titan", "bennu", "ryugu", "sky"];

export function SongExplorer({
  songs,
  selectedId,
  onSelect,
  onCue,
  onFullSong,
}: {
  songs: MediaItem[];
  selectedId: string | null;
  onSelect: (item: MediaItem) => void;
  onCue: (item: MediaItem, cue: MediaItem["place_cues"][number]) => void;
  onFullSong: () => void;
}) {
  const selected = songs.find((song) => song.id === selectedId) ?? songs[0] ?? null;
  return (
    <section className="mode-panel panel-songs">
      <h2>Songs & locations</h2>
      <p className="help">Pick a song, then a lyric stop. The player loops that moment. Play Full Song lets the map move freely.</p>
      <button type="button" className="primary" onClick={onFullSong}>Play Full Song</button>
      <ul className="mode-list">
        {songs.map((song) => (
          <li key={song.id}>
            <button type="button" className={selected?.id === song.id ? "active" : ""} onClick={() => onSelect(song)}><SourceBadge kind="youtube" /> {song.title}</button>
            {selected?.id === song.id && song.place_cues.map((cue) => (
              <button key={`${cue.at}-${cue.label}`} type="button" className="ghost" onClick={() => onCue(song, cue)}>{cue.label}</button>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function StoriesShelf({ items }: { items: MediaItem[] }) {
  const stories = items.filter((item) => item.media_type === "story" || item.culture_kind === "story" || item.culture_kind === "novel" || item.gutenberg_url);
  return (
    <section className="mode-panel panel-stories">
      <h2>Stories, novels & articles</h2>
      <p className="help">Open a Scrollytelling StoryMap, or a Project Gutenberg novel pin.</p>
      <ul className="mode-list">
        {stories.map((item) => (
          <li key={item.id} className={`story-card ${isSubstackStory(item) ? "substack" : isArticleStory(item) ? "x-article" : ""}`}>
            {isStoryMapItem(item) ? <a href={`/stories/${encodeURIComponent(item.id)}`}><strong>{item.title}</strong></a> : <strong>{item.title}</strong>}
            {isSubstackStory(item) ? <SourceBadge kind="substack" /> : isArticleStory(item) ? <SourceBadge kind="x" /> : <span className="help">{item.culture_kind === "novel" ? "Novel" : "Story"}</span>}
            {isStoryMapItem(item) ? <a className="story-read" href={`/stories/${encodeURIComponent(item.id)}`}>Read Full StoryMap</a> : item.gutenberg_url ? <a href={item.gutenberg_url} target="_blank" rel="noreferrer">Project Gutenberg</a> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LayerManager({
  filter,
  onFilter,
  vectors,
  onToggleVector,
  errors,
  ohmOn,
  onOhm,
}: {
  filter: "all" | "raster" | "vector";
  onFilter: (value: "all" | "raster" | "vector") => void;
  vectors: VectorLayerId[];
  onToggleVector: (id: VectorLayerId) => void;
  errors: Record<string, string>;
  ohmOn: boolean;
  onOhm: (value: boolean) => void;
}) {
  return (
    <section className="mode-panel panel-gis">
      <h2>Raster vs Vector</h2>
      <div className="chip-row">
        {(["all", "raster", "vector"] as const).map((value) => (
          <button key={value} type="button" className={`chip ${filter === value ? "on" : ""}`} onClick={() => onFilter(value)}>{value === "all" ? "All" : value === "raster" ? "Raster" : "Vector"}</button>
        ))}
      </div>
      {filter !== "vector" && RASTER_LAYER_LABELS.map((layer) => (
        <p key={layer.id} className="layer-row"><span className="badge raster">RASTER</span> {layer.label}</p>
      ))}
      {filter !== "raster" && VECTOR_LAYERS.map((layer) => (
        <label key={layer.id} className="layer-row">
          <input
            type="checkbox"
            checked={layer.id === "ohm-timeline" ? ohmOn : vectors.includes(layer.id)}
            onChange={() => layer.id === "ohm-timeline" ? onOhm(!ohmOn) : onToggleVector(layer.id)}
          />
          <span className="badge vector">VECTOR</span> {layer.label}
          {errors[layer.id] && <span className="help"> {errors[layer.id]}</span>}
        </label>
      ))}
      <p className="help">Click a vector feature for its attributes, then View Archive Pins Nearby.</p>
    </section>
  );
}

export function WorldsExplorer({ world, onWorld }: { world: WorldId; onWorld: (world: WorldId) => void }) {
  const labels = Object.fromEntries([...PRIMARY_WORLDS, ...MORE_WORLDS].map((item) => [item.id, item.label]));
  return (
    <section className="mode-panel panel-worlds">
      <h2>Moon, Mars & Deep Sky</h2>
      <p className="help">Earth, then the Moon, Mars, Venus, Ceres, Vesta, Europa, Titan, Bennu, Ryugu, and Sky. Viking panoramas, rover tracks, MOLA hillshade, Apollo traverses, and Milky Way pins stay on the globe.</p>
      <div className="chip-row">
        {WORLD_ORDER.map((id) => (
          <button key={id} type="button" className={`chip ${world === id ? "on" : ""}`} onClick={() => onWorld(id)}>{labels[id] ?? id}</button>
        ))}
      </div>
    </section>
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
}) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const days = useMemo(() => {
    const [year, mon] = month.split("-").map(Number);
    const first = new Date(Date.UTC(year, mon - 1, 1));
    const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    return { start: first.getUTCDay(), count, year, mon };
  }, [month]);
  return (
    <section className="events-drawer panel-events">
      <div className="guide-head">
        <h2>Community calendar</h2>
        <div className="chip-row">
          <button type="button" className={`chip ${view === "month" ? "on" : ""}`} onClick={() => onView("month")}>Month</button>
          <button type="button" className={`chip ${view === "list" ? "on" : ""}`} onClick={() => onView("list")}>List</button>
        </div>
      </div>
      {view === "month" && (
        <>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
          <div className="month-grid">
            {Array.from({ length: days.start }).map((_, index) => <span key={`pad-${index}`} />)}
            {Array.from({ length: days.count }).map((_, index) => {
              const day = index + 1;
              const key = `${month}-${String(day).padStart(2, "0")}`;
              const hits = events.filter((event) => event.starts_at.slice(0, 10) === key || (event.ends_at && event.starts_at.slice(0, 10) <= key && event.ends_at.slice(0, 10) >= key));
              return (
                <button key={key} type="button" className={hits.some((event) => event.id === selectedId) ? "active" : ""} onClick={() => hits[0] && onSelect(hits[0])}>
                  {day}{hits.length ? ` · ${hits.length}` : ""}
                </button>
              );
            })}
          </div>
        </>
      )}
      <ul className="mode-list">
        {events.filter((event) => view === "list" || event.starts_at.slice(0, 7) === month || (event.ends_at && event.ends_at.slice(0, 7) >= month && event.starts_at.slice(0, 7) <= month)).map((event) => (
          <li key={event.id} className={event.id === selectedId ? "is-active" : ""}>
            <button type="button" onClick={() => onSelect(event)}>{event.title}</button>
            <span className="help">{new Date(event.starts_at).toLocaleString()} · {event.venue}</span>
            <button type="button" className="ghost" onClick={() => downloadIcs(event)}>Download .ics</button>
          </li>
        ))}
      </ul>
      <h3>Add Community Event</h3>
      <input placeholder="Title" value={draft.title} onChange={(event) => onDraft({ ...draft, title: event.target.value })} />
      <input type="datetime-local" value={draft.starts_at} onChange={(event) => onDraft({ ...draft, starts_at: event.target.value })} />
      <input placeholder="Venue name" value={draft.venue} onChange={(event) => onDraft({ ...draft, venue: event.target.value })} />
      <input placeholder="Category" value={draft.category} onChange={(event) => onDraft({ ...draft, category: event.target.value })} />
      <textarea placeholder="Description" value={draft.description} onChange={(event) => onDraft({ ...draft, description: event.target.value })} />
      <input placeholder="Optional https URL" value={draft.url} onChange={(event) => onDraft({ ...draft, url: event.target.value })} />
      <button type="button" onClick={onPlace}>{placing ? "Click the map to place the pin" : "Click map to place pin"}</button>
      <p className="help">{draft.lat && draft.lon ? `${draft.lat}, ${draft.lon}` : "No pin yet"}</p>
      <button type="button" className="primary" onClick={onSave}>Save event</button>
      {message && <p className="help">{message}</p>}
    </section>
  );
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
}) {
  const stats = stateStats as { usps: string; name: string; population: number; density: number; medianAge: number; nationalParks: number }[];
  const paintedCount = Object.keys(payload.painted).length;
  const permalink = savedId ? `${window.location.origin}/maps/${savedId}` : "";
  const tweet = savedId ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} — ${permalink}`)}` : "";
  return (
    <section className="mode-panel panel-studio">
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
              <button key={category.id} type="button" className={`chip ${activeCategory === category.id ? "on" : ""}`} style={{ borderColor: category.color }} onClick={() => onCategory(category.id)}>{category.label}</button>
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
    </section>
  );
}

export function UploadWizard({
  onClose,
  onPlacing,
  placed,
  onSaved,
}: {
  onClose: () => void;
  onPlacing: (placing: boolean) => void;
  placed: { lat: string; lon: string } | null;
  onSaved: (message: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState<"photo" | "video" | "story" | "matterport">("photo");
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

  async function submit() {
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
    <section className="mode-panel panel-upload">
      <h2>Upload wizard</h2>
      <p className="help">Step {step} of 4</p>
      {step === 1 && (
        <div className="guide-cards">
          {([["photo", "Photo"], ["video", "Video"], ["story", "Story / Article"], ["matterport", "Matterport 3D Walkthrough"]] as const).map(([id, label]) => (
            <button key={id} type="button" className={kind === id ? "active" : ""} onClick={() => setKind(id)}>{label}</button>
          ))}
        </div>
      )}
      {step === 2 && (
        <>
          <label className="upload-drop">Drop or choose a file<input type="file" accept={kind === "video" ? "video/mp4" : "image/jpeg,image/png,image/webp"} onChange={(event) => void onFile(event.target.files?.[0] ?? null)} /></label>
          {kind === "story" && <textarea value={excerpt} onChange={(event) => setExcerpt(event.target.value)} placeholder="Story text" />}
          {kind === "matterport" && <input value={matterport} onChange={(event) => setMatterport(event.target.value)} placeholder="Matterport URL" />}
          <button type="button" onClick={() => onPlacing(true)}>Click map to drop a pin</button>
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
        {step > 1 && <button type="button" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 4 && <button type="button" className="primary" onClick={() => setStep(step + 1)}>Next</button>}
        {step === 4 && <button type="button" className="primary" onClick={() => void submit()}>Publish into the archive</button>}
      </div>
    </section>
  );
}

export { DEFAULT_CATEGORIES, emptyPayload };
