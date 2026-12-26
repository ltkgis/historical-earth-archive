"use client";

import { useEffect, useMemo, useState } from "react";
import { MapView, type MapFocus } from "./MapView";
import { SUMMIT_COLLECTION_NAME } from "@/lib/summit-seed";
import { GROK_BOT_PROMPT } from "@/lib/grok-prompt";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  LICENSE_LABELS,
  SUBJECT_TAGS,
  type ContributorRoll,
  type License,
  type MediaItem,
  type Verification,
} from "@/lib/types";
import { IMPORT_SCHEMA } from "@/lib/schema";

const NOW = new Date().getFullYear();
const STATUS_LABEL: Record<string, string> = {
  exact_georeferenced: "Exact georeferenced",
  community_verified: "Community verified",
  candidate: "Candidate",
  unplaced: "Unplaced",
};

type Filters = {
  yearStart: number;
  yearEnd: number;
  tags: string[];
  media: string[];
  alteration: string[];
  status: string[];
  categories: string[];
  contributor: string | null;
  collection: string | null;
};

const emptyContribute = {
  title: "",
  media_type: "photo",
  capture_date: "",
  capture_date_end: "",
  date_precision: "year",
  lat: "",
  lon: "",
  spatial_accuracy_m: "50",
  camera_heading_deg: "",
  original_format: "print",
  alteration_flag: "unedited_scan",
  license: "public_domain" as License,
  provenance: "",
  source_url: "",
  image_url: "",
  embed_url: "",
  contributor_name: "",
  contributor_handle: "",
  collection_name: "",
  category: "home_movies_family",
  evidence_notes: "",
  tags: [] as string[],
  attested: false,
};

export function ArchiveApp() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ item: MediaItem; verifications: Verification[] } | null>(null);
  const [globe, setGlobe] = useState(false);
  const [basemap, setBasemap] = useState<"satellite" | "streets" | "topo">("satellite");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    yearStart: 1826,
    yearEnd: NOW,
    tags: [],
    media: [],
    alteration: [],
    status: [],
    categories: [],
    contributor: null,
    collection: null,
  });
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [modal, setModal] = useState<"contribute" | "guide" | "contributors" | "gis" | null>(null);
  const [copiedGis, setCopiedGis] = useState("");
  const [contributeMode, setContributeMode] = useState<"single" | "batch">("single");
  const [form, setForm] = useState(emptyContribute);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [geoFile, setGeoFile] = useState<File | null>(null);
  const [stillFiles, setStillFiles] = useState<FileList | null>(null);
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [contributors, setContributors] = useState<ContributorRoll[]>([]);
  const [localGeojson, setLocalGeojson] = useState<{ type: string; features?: unknown[] } | null>(null);
  const [verifyNote, setVerifyNote] = useState("");
  const [suggestLat, setSuggestLat] = useState("");
  const [suggestLon, setSuggestLon] = useState("");
  const [suggestHeading, setSuggestHeading] = useState("");
  const [takedownNote, setTakedownNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  function closeModal() {
    setModal(null);
    setPlacing(false);
  }

  function revealModalStatus() {
    requestAnimationFrame(() => {
      document.querySelector(".modal")?.scrollTo({ top: 0 });
    });
  }

  async function refresh() {
    const res = await fetch("/api/items");
    const data = (await res.json()) as { items: MediaItem[] };
    setItems(data.items ?? []);
  }

  useEffect(() => {
    if (window.innerWidth >= 860) setFiltersOpen(true);
  }, []);

  useEffect(() => {
    refresh().catch(() => setError("Could not load archive pins."));
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    fetch(`/api/items/${selectedId}`)
      .then((res) => res.json())
      .then((data) => setDetail(data.item ? data : null))
      .catch(() => setDetail(null));
  }, [selectedId]);

  const visible = useMemo(() => {
    return items.filter((item) => {
      if (
        item.capture_year !== null &&
        (item.capture_year < filters.yearStart || item.capture_year > filters.yearEnd)
      ) {
        return false;
      }
      if (filters.tags.length && !filters.tags.some((tag) => item.subject_tags.includes(tag))) return false;
      if (filters.media.length && !filters.media.includes(item.media_type)) return false;
      if (filters.alteration.length && !filters.alteration.includes(item.alteration_flag)) return false;
      if (filters.status.length && !filters.status.includes(item.verification_status)) return false;
      if (filters.categories.length && (!item.category || !filters.categories.includes(item.category))) return false;
      if (filters.contributor && item.contributor_name !== filters.contributor) return false;
      if (filters.collection && item.collection_name !== filters.collection) return false;
      return true;
    });
  }, [items, filters]);

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  async function openContributors() {
    const res = await fetch("/api/contributors");
    const data = (await res.json()) as { contributors: ContributorRoll[] };
    setContributors(data.contributors ?? []);
    setModal("contributors");
  }

  async function submitSingle(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!form.attested) {
      setError("Check the legal rights affirmation before submitting.");
      revealModalStatus();
      return;
    }
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "tags" || key === "attested") return;
      body.set(key, String(value));
    });
    form.tags.forEach((tag) => body.append("subject_tags", tag));
    body.set("rights_attestation", "true");
    if (imageFile) body.set("image", imageFile);
    const res = await fetch("/api/contribute", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Submission failed");
      revealModalStatus();
      return;
    }
    setMessage("Saved to the moderation queue. It will appear on the public map after approval.");
    revealModalStatus();
    setForm(emptyContribute);
    setImageFile(null);
    setFileInputKey((value) => value + 1);
    setPlacing(false);
  }

  async function submitBatch(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!form.attested) {
      setError("Check the legal rights affirmation before submitting.");
      revealModalStatus();
      return;
    }
    if (!geoFile) {
      setError("Attach a GeoJSON FeatureCollection.");
      revealModalStatus();
      return;
    }
    const body = new FormData();
    body.set("geojson", geoFile);
    body.set("license", form.license);
    body.set("contributor_name", form.contributor_name);
    body.set("contributor_handle", form.contributor_handle);
    body.set("collection_name", form.collection_name);
    body.set("rights_attestation", "true");
    if (stillFiles) Array.from(stillFiles).forEach((file) => body.append("stills", file));
    const res = await fetch("/api/contribute/batch", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Batch submission failed");
      revealModalStatus();
      return;
    }
    setMessage(`${data.count} pins saved to the moderation queue.`);
    revealModalStatus();
    setGeoFile(null);
    setStillFiles(null);
    setFileInputKey((value) => value + 1);
  }

  async function sendVerification(action: "confirm" | "adjust" | "dispute") {
    if (!selectedId) return;
    const res = await fetch(`/api/items/${selectedId}/verifications`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        note: verifyNote,
        suggested_lat: suggestLat,
        suggested_lon: suggestLon,
        suggested_heading_deg: suggestHeading,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save verification");
      return;
    }
    setVerifyNote("");
    const refreshed = await fetch(`/api/items/${selectedId}`).then((r) => r.json());
    setDetail(refreshed);
  }

  async function sendTakedown() {
    if (!selectedId) return;
    const res = await fetch("/api/takedown", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ media_item_id: selectedId, note: takedownNote }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not log takedown");
      return;
    }
    setTakedownNote("");
    setMessage("Takedown report logged for admin review.");
  }

  function jumpToSummitCollection() {
    const summit = items.filter(
      (item) => item.collection_name === SUMMIT_COLLECTION_NAME && item.lat !== null && item.lon !== null,
    );
    setGlobe(false);
    setBasemap("streets");
    setSelectedId(null);
    setFiltersOpen(false);
    setFilters({
      yearStart: 1826,
      yearEnd: NOW,
      tags: [],
      media: [],
      alteration: [],
      status: [],
      categories: [],
      contributor: null,
      collection: SUMMIT_COLLECTION_NAME,
    });
    if (!summit.length) return;
    const lons = summit.map((item) => item.lon as number);
    const lats = summit.map((item) => item.lat as number);
    setFocus({
      bounds: [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      nonce: Date.now(),
    });
  }

  function compareLinks(item: MediaItem) {
    if (item.lat === null || item.lon === null) return null;
    const heading = item.camera_heading_deg;
    const street =
      item.street_view_url ||
      (heading === null
        ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${item.lat},${item.lon}`
        : `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${item.lat},${item.lon}&heading=${heading}`);
    const sat = `https://www.google.com/maps/@${item.lat},${item.lon},18z/data=!3m1!1e3`;
    const earth =
      heading === null
        ? `https://earth.google.com/web/search/${item.lat},${item.lon}`
        : `https://earth.google.com/web/@${item.lat},${item.lon},800a,1200d,35y,${heading}h,0t,0r`;
    return { street, sat, earth };
  }

  const selected = detail?.item;
  const links = selected ? compareLinks(selected) : null;

  return (
    <div className="app-shell">
      <MapView
        items={visible}
        localGeojson={localGeojson}
        globe={globe}
        basemap={basemap}
        placing={placing}
        focus={focus}
        onSelect={setSelectedId}
        onPlace={(lat, lon) => {
          setForm((prev) => ({ ...prev, lat: lat.toFixed(6), lon: lon.toFixed(6) }));
          setPlacing(false);
        }}
      />

      <div className="toolbar">
        <div className="brand">
          <h1>Primary-Source Visual History of Earth</h1>
          <p>Worldwide historical photo and film GIS archive, 1826–present</p>
        </div>
        <div className="toolbar-actions">
          <button className={basemap === "satellite" ? "active" : ""} onClick={() => setBasemap("satellite")}>Satellite</button>
          <button className={basemap === "streets" ? "active" : ""} onClick={() => setBasemap("streets")}>Streets</button>
          <button className={basemap === "topo" ? "active" : ""} onClick={() => setBasemap("topo")}>Topo</button>
          <button className={globe ? "active" : ""} onClick={() => setGlobe((v) => !v)}>{globe ? "Globe on" : "3D globe"}</button>
          <button className={filters.collection === SUMMIT_COLLECTION_NAME ? "active" : ""} onClick={jumpToSummitCollection}>Summit Inn / Cloudcroft Collection</button>
          <button onClick={() => setFiltersOpen((v) => !v)}>Filters</button>
          <button onClick={() => { setModal("contribute"); setError(""); setMessage(""); }}>Contribute</button>
          <button onClick={() => setModal("guide")}>Digitize Guide</button>
          <button onClick={() => setModal("gis")}>Use in GIS</button>
          <button onClick={openContributors}>Contributors</button>
          <a className="ghost" href="/api/items.geojson?download=1">Download GeoJSON</a>
          <label className="ghost" style={{ padding: "7px 10px", border: "1px solid var(--line)", background: "white" }}>
            Overlay Local GeoJSON (Private)
            <input
              type="file"
              accept=".geojson,application/geo+json,application/json"
              hidden
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const parsed = JSON.parse(text) as { type: string; features?: unknown[] };
                setLocalGeojson(parsed);
              }}
            />
          </label>
          <a className="ghost" href="/admin">Admin</a>
        </div>
      </div>

      {filtersOpen && (
        <aside className="panel">
          <h2>Filters</h2>
          <p className="help">{visible.length} of {items.length} approved pins in view</p>
          {filters.contributor && (
            <p className="help">
              Contributor: {filters.contributor}{" "}
              <button className="ghost" onClick={() => setFilters((f) => ({ ...f, contributor: null }))}>Clear</button>
            </p>
          )}
          {filters.collection && (
            <p className="help">
              Collection: {filters.collection}{" "}
              <button className="ghost" onClick={() => setFilters((f) => ({ ...f, collection: null }))}>Clear</button>
            </p>
          )}
          <label>Category</label>
          <div className="chip-row">
            {CATEGORIES.map((category) => (
              <button key={category.id} className={`chip ${filters.categories.includes(category.id) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, categories: toggle(f.categories, category.id) }))}>{category.label}</button>
            ))}
          </div>
          <label>Subject tags</label>
          <div className="chip-row">
            {SUBJECT_TAGS.map((tag) => (
              <button key={tag} className={`chip ${filters.tags.includes(tag) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, tags: toggle(f.tags, tag) }))}>{tag}</button>
            ))}
          </div>
          <label>Media type</label>
          <div className="chip-row">
            {["photo", "film_clip", "film_still"].map((tag) => (
              <button key={tag} className={`chip ${filters.media.includes(tag) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, media: toggle(f.media, tag) }))}>{tag}</button>
            ))}
          </div>
          <label>Alteration</label>
          <div className="chip-row">
            {["unedited_scan", "restored", "ai_upscaled"].map((tag) => (
              <button key={tag} className={`chip ${filters.alteration.includes(tag) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, alteration: toggle(f.alteration, tag) }))}>{tag}</button>
            ))}
          </div>
          <label>Verification</label>
          <div className="chip-row">
            {Object.keys(STATUS_LABEL).map((tag) => (
              <button key={tag} className={`chip ${filters.status.includes(tag) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, status: toggle(f.status, tag) }))}>{STATUS_LABEL[tag]}</button>
            ))}
          </div>
        </aside>
      )}

      <div className="legend">
        <span><i className="swatch" style={{ background: "#0f7a4d" }} /> Exact</span>
        <span><i className="swatch" style={{ background: "#1d5f9a" }} /> Community</span>
        <span><i className="swatch" style={{ background: "#b7791f" }} /> Candidate</span>
        <span><i className="swatch" style={{ background: "#6d4aa8" }} /> Unplaced / local</span>
      </div>

      <div className="timeline">
        <div className="year-readout">{filters.yearStart} – {filters.yearEnd}</div>
        <div>
          <input type="range" min={1826} max={NOW} value={filters.yearStart} onChange={(e) => setFilters((f) => ({ ...f, yearStart: Math.min(Number(e.target.value), f.yearEnd) }))} />
          <input type="range" min={1826} max={NOW} value={filters.yearEnd} onChange={(e) => setFilters((f) => ({ ...f, yearEnd: Math.max(Number(e.target.value), f.yearStart) }))} />
          <div className="chip-row" style={{ marginTop: 6 }}>
            {CATEGORIES.map((category) => (
              <button key={category.id} className={`chip ${filters.categories.includes(category.id) ? "on" : ""}`} onClick={() => setFilters((f) => ({ ...f, categories: toggle(f.categories, category.id) }))}>{category.label}</button>
            ))}
          </div>
        </div>
        <div className="help">Time slider and category filter</div>
      </div>

      {selected && (
        <aside className="drawer">
          <button className="ghost" onClick={() => setSelectedId(null)}>Close</button>
          <h2>{selected.title}</h2>
          {selected.description && <p className="help">{selected.description}</p>}
          <div className="credit">
            Contributed by {selected.contributor_name}
            {selected.contributor_handle ? ` · ${selected.contributor_handle}` : ""}
            {selected.collection_name ? ` · ${selected.collection_name}` : ""}
          </div>
          {selected.embed_url ? (
            <iframe src={selected.embed_url} title={selected.title} allow="fullscreen" />
          ) : selected.image_url ? (
            <img src={selected.image_url} alt={selected.title} />
          ) : null}
          <dl className="meta">
            <dt>Date</dt><dd>{selected.date_label || selected.capture_date}{selected.capture_date_end ? ` – ${selected.capture_date_end}` : ""} ({selected.date_precision})</dd>
            <dt>Coordinates</dt><dd>{selected.lat ?? "—"}, {selected.lon ?? "—"}</dd>
            <dt>Accuracy</dt><dd>{selected.spatial_accuracy_m ? `±${selected.spatial_accuracy_m} m` : "—"}</dd>
            <dt>Heading</dt><dd>{selected.camera_heading_deg !== null ? `${selected.camera_heading_deg}°` : "—"}</dd>
            <dt>Format</dt><dd>{selected.original_format ?? "—"}</dd>
            <dt>Category</dt><dd>{selected.category ? CATEGORY_LABELS[selected.category] ?? selected.category : "—"}</dd>
            <dt>Media</dt><dd>{selected.media_type}</dd>
            <dt>Alteration</dt><dd>{selected.alteration_flag}</dd>
            <dt>Status</dt><dd>{STATUS_LABEL[selected.verification_status]}</dd>
            <dt>License</dt><dd>{LICENSE_LABELS[selected.license]}</dd>
            <dt>Provenance</dt><dd>{selected.provenance}</dd>
            {selected.evidence_notes && (<><dt>Source notes</dt><dd>{selected.evidence_notes}</dd></>)}
          </dl>
          {selected.source_url && <p><a href={selected.source_url} target="_blank" rel="noreferrer">Source record</a></p>}
          {links && (
            <div className="compare-row">
              <a className="primary" href={links.street} target="_blank" rel="noreferrer">Compare Now: Street View</a>
              <a className="ghost" href={links.sat} target="_blank" rel="noreferrer">Satellite</a>
              <a className="ghost" href={links.earth} target="_blank" rel="noreferrer">Google Earth 3D</a>
            </div>
          )}
          <div className="audit">
            <h2>Community verification</h2>
            <ul>
              {(detail?.verifications ?? []).map((entry) => (
                <li key={entry.id}><strong>{entry.action}</strong> — {entry.note || "No note"}</li>
              ))}
            </ul>
            <textarea value={verifyNote} onChange={(e) => setVerifyNote(e.target.value)} placeholder="Evidence note" rows={3} style={{ width: "100%" }} />
            <div className="grid-2">
              <input placeholder="Suggested lat" value={suggestLat} onChange={(e) => setSuggestLat(e.target.value)} />
              <input placeholder="Suggested lon" value={suggestLon} onChange={(e) => setSuggestLon(e.target.value)} />
            </div>
            <input placeholder="Suggested heading" value={suggestHeading} onChange={(e) => setSuggestHeading(e.target.value)} style={{ width: "100%", marginTop: 6 }} />
            <div className="row">
              <button onClick={() => sendVerification("confirm")}>Confirm</button>
              <button onClick={() => sendVerification("adjust")}>Adjust</button>
              <button onClick={() => sendVerification("dispute")}>Dispute</button>
            </div>
          </div>
          <div className="audit">
            <h2>Report / Copyright Takedown</h2>
            <textarea value={takedownNote} onChange={(e) => setTakedownNote(e.target.value)} placeholder="Describe the rights concern" rows={3} style={{ width: "100%" }} />
            <button className="danger" onClick={sendTakedown}>Report / Copyright Takedown</button>
          </div>
        </aside>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className={`modal ${modal === "guide" || modal === "gis" ? "wide" : ""}`} onClick={(e) => e.stopPropagation()}>
            <button className="ghost modal-close" onClick={closeModal}>Close</button>
            {modal === "contribute" && (
              <>
                <h2>Contribute Photo / Film</h2>
                {error && <p className="error">{error}</p>}
                {message && <p className="ok">{message}</p>}
                <div className="row">
                  <button className={contributeMode === "single" ? "primary" : ""} onClick={() => setContributeMode("single")}>Single item</button>
                  <button className={contributeMode === "batch" ? "primary" : ""} onClick={() => setContributeMode("batch")}>Batch GeoJSON</button>
                </div>
                {contributeMode === "single" ? (
                  <form onSubmit={submitSingle}>
                    <div className="field"><label>Title</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
                    <div className="grid-2">
                      <div className="field"><label>Public credit name</label><input value={form.contributor_name} onChange={(e) => setForm({ ...form, contributor_name: e.target.value })} required /></div>
                      <div className="field"><label>Handle or https link</label><input value={form.contributor_handle} onChange={(e) => setForm({ ...form, contributor_handle: e.target.value })} /></div>
                    </div>
                    <div className="field"><label>Collection name</label><input value={form.collection_name} onChange={(e) => setForm({ ...form, collection_name: e.target.value })} /></div>
                    <div className="field"><label>Category</label>
                      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                        {CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                      </select>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Latitude</label><input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} /></div>
                      <div className="field"><label>Longitude</label><input value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} /></div>
                    </div>
                    <button type="button" onClick={() => setPlacing(true)}>{placing ? "Click the map to place the pin" : "Click map to place pin"}</button>
                    <div className="grid-2">
                      <div className="field"><label>Accuracy ± meters</label><input value={form.spatial_accuracy_m} onChange={(e) => setForm({ ...form, spatial_accuracy_m: e.target.value })} /></div>
                      <div className="field"><label>Camera heading 0–359</label><input value={form.camera_heading_deg} onChange={(e) => setForm({ ...form, camera_heading_deg: e.target.value })} /></div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Capture date</label><input value={form.capture_date} onChange={(e) => setForm({ ...form, capture_date: e.target.value })} placeholder="1941-08-13 or 1941" required /></div>
                      <div className="field"><label>End date</label><input value={form.capture_date_end} onChange={(e) => setForm({ ...form, capture_date_end: e.target.value })} /></div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Date precision</label>
                        <select value={form.date_precision} onChange={(e) => setForm({ ...form, date_precision: e.target.value })}>
                          {["day", "month", "year", "decade", "circa"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="field"><label>Media type</label>
                        <select value={form.media_type} onChange={(e) => setForm({ ...form, media_type: e.target.value })}>
                          {["photo", "film_clip", "film_still"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Original format</label>
                        <select value={form.original_format} onChange={(e) => setForm({ ...form, original_format: e.target.value })}>
                          {["8mm", "16mm", "35mm", "glass_plate", "print", "slide"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="field"><label>Alteration</label>
                        <select value={form.alteration_flag} onChange={(e) => setForm({ ...form, alteration_flag: e.target.value })}>
                          {["unedited_scan", "restored", "ai_upscaled"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                    </div>
                    <label>Subject tags</label>
                    <div className="chip-row">
                      {SUBJECT_TAGS.map((tag) => (
                        <button type="button" key={tag} className={`chip ${form.tags.includes(tag) ? "on" : ""}`} onClick={() => setForm({ ...form, tags: toggle(form.tags, tag) })}>{tag}</button>
                      ))}
                    </div>
                    <div className="field"><label>Upload still (JPEG/PNG/WebP, max 2 MB)</label><input key={`still-${fileInputKey}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} /></div>
                    <div className="field"><label>Or public image URL</label><input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
                    <div className="field"><label>Internet Archive or YouTube URL</label><input value={form.embed_url} onChange={(e) => setForm({ ...form, embed_url: e.target.value })} /></div>
                    <div className="field"><label>Provenance</label><textarea value={form.provenance} onChange={(e) => setForm({ ...form, provenance: e.target.value })} rows={3} /></div>
                    <div className="field"><label>Evidence notes</label><textarea value={form.evidence_notes} onChange={(e) => setForm({ ...form, evidence_notes: e.target.value })} rows={2} /></div>
                    <div className="field"><label>Source URL</label><input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} /></div>
                    <LegalFields form={form} setForm={setForm} />
                    <button className="primary" type="submit">Submit for moderation</button>
                  </form>
                ) : (
                  <form onSubmit={submitBatch}>
                    <p className="help">Upload a GeoJSON FeatureCollection prepared by hand or with the Digitize Guide. Matching stills can be attached; each feature may also carry an image_url. Every pin still waits in the moderation queue.</p>
                    <div className="field"><label>Public credit name</label><input value={form.contributor_name} onChange={(e) => setForm({ ...form, contributor_name: e.target.value })} required /></div>
                    <div className="grid-2">
                      <div className="field"><label>Handle or https link</label><input value={form.contributor_handle} onChange={(e) => setForm({ ...form, contributor_handle: e.target.value })} /></div>
                      <div className="field"><label>Collection name</label><input value={form.collection_name} onChange={(e) => setForm({ ...form, collection_name: e.target.value })} /></div>
                    </div>
                    <div className="field"><label>GeoJSON file</label><input key={`geo-${fileInputKey}`} type="file" accept=".geojson,application/geo+json,application/json" onChange={(e) => setGeoFile(e.target.files?.[0] ?? null)} /></div>
                    <div className="field"><label>Matching stills</label><input key={`stills-${fileInputKey}`} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setStillFiles(e.target.files)} /></div>
                    <LegalFields form={form} setForm={setForm} />
                    <button className="primary" type="submit">Submit batch for moderation</button>
                  </form>
                )}
              </>
            )}

            {modal === "guide" && (
              <>
                <h2>Digitize & Geolocate with Grok Bot / AI</h2>
                <p className="help">A practical path from a shoebox print or home movie to a legally attested archive pin. The import schema is versioned so newer vision models can fill the same package without changing the app.</p>
                <ol className="steps">
                  <li><strong>Prints and slides.</strong> Scan at 600 dpi or higher as an unedited master TIFF or high-quality JPEG. Do not overwrite that master with cleanup, colorization, or AI upscaling. Save any restored copy as a separate file and label it restored or ai_upscaled.</li>
                  <li><strong>8mm, Super 8, and 16mm.</strong> Use a film scanner or a reputable transfer service. Keep the raw transfer. Note reel number, camera original format, and any splices. Extract landmark stills from stable frames, not motion-blurred transitions.</li>
                  <li><strong>VHS and other tape.</strong> Capture the tape once to a lossless or high-bitrate master. Do not use a restored YouTube rip as the archival file. Pull stills from the master.</li>
                  <li><strong>What to record.</strong> Write the date or date range, who made the image, where the camera stood, which way it faced, and how you know. If the place is only approximate, say so and give a wide accuracy radius.</li>
                  <li><strong>Landmarks.</strong> Prefer a still that shows a lasting feature: a skyline, glacier snout, bridge, shoreline, or monument. Those frames georeference more reliably than close-ups of people.</li>
                  <li><strong>Rights.</strong> Contribute only works you own, family works you are authorized to share, or verified public-domain material. The Contribute form requires a license choice and a legal affirmation. New pins stay hidden until moderation.</li>
                </ol>
                <h2>Prepare with Grok Bot / AI</h2>
                <p className="help">Copy the vision-geolocation prompt into Grok Bot or any later vision model, attach your scans or transfers, and ask it to return a schema 1.0 GeoJSON plus stills package. Then use Contribute → Batch GeoJSON.</p>
                <pre className="prompt">{GROK_BOT_PROMPT}</pre>
                <div className="row">
                  <button className="primary" onClick={async () => { await navigator.clipboard.writeText(GROK_BOT_PROMPT); setCopied(true); }}>Copy Grok Bot Prompt</button>
                  <button onClick={async () => { await navigator.clipboard.writeText(JSON.stringify(IMPORT_SCHEMA, null, 2)); setCopied(true); }}>Copy import schema 1.0</button>
                </div>
                {copied && <p className="ok">Copied.</p>}
                <p className="help">Live schema: <a href="/api/schema">/api/schema</a></p>
                <pre className="prompt">{JSON.stringify(IMPORT_SCHEMA, null, 2)}</pre>
              </>
            )}

            {modal === "gis" && (
              <GisPanel copied={copiedGis} onCopied={setCopiedGis} />
            )}

            {modal === "contributors" && (
              <>
                <h2>Contributors</h2>
                <p className="help">Approved public credits. Select a name to show only that contributor’s pins on the map.</p>
                <table>
                  <thead><tr><th>Contributor</th><th>Approved pins</th><th>Verified</th><th>Earliest year</th><th></th></tr></thead>
                  <tbody>
                    {contributors.map((row) => (
                      <tr key={row.contributor_name}>
                        <td>{row.contributor_name}{row.contributor_handle ? ` (${row.contributor_handle})` : ""}</td>
                        <td>{row.pin_count}</td>
                        <td>{row.verified_count}</td>
                        <td>{row.earliest_year}</td>
                        <td><button onClick={() => { setFilters((f) => ({ ...f, contributor: row.contributor_name })); setModal(null); }}>View pins</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GisPanel({ copied, onCopied }: { copied: string; onCopied: (value: string) => void }) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const geojson = `${origin}/api/items.geojson`;
  const kml = `${origin}/api/items.kml`;
  const csv = `${origin}/api/items.csv`;
  const snippets = {
    "QGIS": `Layer → Add Layer → Add Vector Layer → Source type: Protocol: HTTP(S) → Protocol: HTTP(S) → URI: ${geojson}\nOr download GeoJSON / CSV from the buttons above and open the file in QGIS.`,
    "ArcGIS Pro / ArcGIS Online": `ArcGIS Pro: Map → Add Data → Data From Path → ${geojson}\nAlso: Add Data → GeoJSON, or add the CSV and set latitude / longitude fields.\nArcGIS Online Map Viewer and 3D Scene Viewer: Add → Add layer from URL → GeoJSON ${geojson} or CSV ${csv}.`,
    "Google Earth Pro / Web": `Open ${kml} in Google Earth Pro or Google Earth Web. Each pin has a TimeStamp year, so the built-in historical time slider works. The balloon shows a thumbnail and source link.`,
    "Python / GDAL / PostGIS / R": `import geopandas as gpd\ngdf = gpd.read_file("${geojson}")\nprint(gdf[["title", "capture_year", "category", "latitude", "longitude"]].head())\n\nogr2ogr -f GPKG earth-archive.gpkg "${geojson}"\nogr2ogr -f PostgreSQL PG:"dbname=gis" "${geojson}" -nln earth_archive\n\nlibrary(sf)\npins <- st_read("${geojson}")`,
  };
  async function copy(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    onCopied(key);
  }
  return (
    <>
      <h2>Use in GIS</h2>
      <p className="help">Approved pins only. These live endpoints stay free and need no API key.</p>
      <div className="row">
        <a className="primary" href="/api/items.geojson?download=1">Download GeoJSON</a>
        <a className="ghost" href="/api/items.kml?download=1">Download KML</a>
        <a className="ghost" href="/api/items.csv?download=1">Download CSV</a>
      </div>
      <p className="help">Live URLs: <a href={geojson}>{geojson}</a> · <a href={kml}>{kml}</a> · <a href={csv}>{csv}</a></p>
      {Object.entries(snippets).map(([key, text]) => (
        <div key={key} className="field">
          <label>{key}</label>
          <pre className="prompt">{text}</pre>
          <button onClick={() => copy(key, text)}>{copied === key ? "Copied" : "Copy instructions"}</button>
        </div>
      ))}
    </>
  );
}

function LegalFields({
  form,
  setForm,
}: {
  form: typeof emptyContribute;
  setForm: (value: typeof emptyContribute) => void;
}) {
  return (
    <>
      <div className="field">
        <label>License</label>
        <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value as License })}>
          {Object.entries(LICENSE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <label className="help">
        <input type="checkbox" checked={form.attested} onChange={(e) => setForm({ ...form, attested: e.target.checked })} />{" "}
        I affirm that I hold the rights to share this work, or that the work is verified public domain, and that the metadata I entered is true to the best of my knowledge.
      </label>
    </>
  );
}
