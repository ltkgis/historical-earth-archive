"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CATEGORIES, type MediaItem } from "@/lib/types";

const CATEGORY_COLORS: Record<string, string> = {
  forest_ecology: "#3B8C5A",
  glaciers_snowpack: "#2E8BC0",
  coastlines_hydrology: "#1F9D8B",
  urban_architecture: "#D97706",
  home_movies_family: "#C94A7C",
  landmarks_roads: "#8d4328",
  civic_property_land_use: "#6d4aa8",
};

export function ExplorePanel({
  items,
  category,
  mediaTab,
  onCategory,
  onMediaTab,
  onOpen,
  onShowOnMap,
  onBack,
  moreFilters,
  onDroneFlights,
  onFilters,
}: {
  items: MediaItem[];
  category: string | null;
  mediaTab: "all" | "photo" | "film" | "scan";
  onCategory: (category: string | null) => void;
  onMediaTab: (tab: "all" | "photo" | "film" | "scan") => void;
  onOpen: (item: MediaItem) => void;
  onShowOnMap: () => void;
  onBack: () => void;
  moreFilters: ReactNode;
  onDroneFlights: () => void;
  onFilters: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (category && item.category !== category) return false;
      if (mediaTab === "photo" && item.media_type !== "photo") return false;
      if (mediaTab === "film" && item.media_type !== "film_clip" && item.media_type !== "film_still") return false;
      if (mediaTab === "scan" && !item.matterport_url) return false;
      return true;
    });
  }, [items, category, mediaTab]);

  return (
    <aside className="panel explore-panel cascade-col-2">
      <button type="button" className="ghost" onClick={onBack}>← All Modes</button>
      <h2>What categories of photos & videos do you want to see?</h2>
      <button type="button" className="drone-jump" onClick={onDroneFlights}>Drone Flights (2016–2021 · 587)</button>
      <button type="button" className="ghost" onClick={onFilters}>Filters</button>
      <div className="explore-categories">
        <button type="button" className={!category ? "active" : ""} onClick={() => onCategory(null)}>
          <i style={{ background: "#D97706" }} />
          <span>All Photos & Videos</span>
          <em>{items.length}</em>
        </button>
        {CATEGORIES.map((entry) => (
          <button key={entry.id} type="button" className={category === entry.id ? "active" : ""} onClick={() => onCategory(entry.id)}>
            <i style={{ background: CATEGORY_COLORS[entry.id] }} />
            <span>{entry.label.replace(/ \(.*\)/, "")}</span>
            <em>{items.filter((item) => item.category === entry.id).length}</em>
          </button>
        ))}
      </div>
      <div className="chip-row">
        {([["all", "All"], ["photo", "Photos"], ["film", "Home Movies"], ["scan", "3D Scans"]] as const).map(([id, label]) => (
          <button key={id} type="button" className={`chip ${mediaTab === id ? "on" : ""}`} onClick={() => onMediaTab(id)}>{label}</button>
        ))}
      </div>
      <p className="help">{filtered.length} shown</p>
      <button type="button" className="primary" onClick={onShowOnMap}>Show on Map</button>
      <ul className="explore-cards">
        {filtered.slice(0, 40).map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => onOpen(item)}>
              {item.image_url ? <img src={item.image_url} alt="" /> : <span className="explore-thumb" />}
              <strong>{item.title}</strong>
              <span>{item.date_label || item.capture_year || "Date unknown"}</span>
              {item.matterport_url && <em className="matterport-badge">Matterport 3D</em>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="ghost" onClick={() => setMoreOpen((value) => !value)}>{moreOpen ? "Hide more filters" : "More filters"}</button>
      {moreOpen && moreFilters}
    </aside>
  );
}
