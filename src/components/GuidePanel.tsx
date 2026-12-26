"use client";

export type GuideMode = "explore" | "upload" | "songs" | "stories" | "gis" | "worlds" | "studio" | "events";

export const GUIDE_CARDS: { id: GuideMode; title: string; blurb: string; color: string }[] = [
  { id: "explore", title: "Explore Historical Photos & Videos", blurb: "Timeline, media filters, clustered pins, and the contributor drawer.", color: "#D97706" },
  { id: "upload", title: "Upload a Photo, Video, or Story", blurb: "A short wizard for photos, video, stories, or a Matterport walkthrough.", color: "#059669" },
  { id: "songs", title: "Play Songs & See Their Locations", blurb: "Song pins, lyric stops, and the floating player while you pan the map.", color: "#7C3AED" },
  { id: "stories", title: "Read Stories, Novels & Articles", blurb: "Struthers, LTKAK articles, Substack, and literary routes.", color: "#15803D" },
  { id: "gis", title: "Historic Maps, LiDAR & GIS Analysis", blurb: "Historic topos, LiDAR, Then & Now, and raster versus vector layers.", color: "#2563EB" },
  { id: "worlds", title: "Explore Moon, Mars & Deep Sky", blurb: "Planetary globes, rover and Apollo tracks, and Milky Way pins.", color: "#4F46E5" },
  { id: "studio", title: "Create My Own Map (Share to X)", blurb: "Paint where you have lived, worked, or visited, then share a permalink.", color: "#E11D48" },
  { id: "events", title: "Local Events & Pull-Up Calendar", blurb: "Cloudcroft and Sacramento Mountains events, synced with map pins.", color: "#0D9488" },
];

export function guideColor(mode: GuideMode | "all" | null) {
  return GUIDE_CARDS.find((card) => card.id === mode)?.color ?? "#1b1712";
}

export function GuidePanel({
  open,
  mode,
  hideOnStartup,
  onToggle,
  onChoose,
  onHideOnStartup,
  onAllTools,
  onAllModes,
}: {
  open: boolean;
  mode: GuideMode | "all" | null;
  hideOnStartup: boolean;
  onToggle: () => void;
  onChoose: (mode: GuideMode) => void;
  onHideOnStartup: (value: boolean) => void;
  onAllTools: () => void;
  onAllModes: () => void;
}) {
  return (
    <>
      <button type="button" className={`guide-tab ${open ? "is-open" : ""}`} onClick={onToggle} aria-expanded={open} title="Fold menu" aria-label="Fold menu">
        ▶
      </button>
      {open && (
        <aside className="guide-panel" aria-label="What do you want to do?">
          <div className="guide-head">
            <h2>What do you want to do?</h2>
            <button type="button" className="guide-fold" onClick={onToggle} title="Fold menu" aria-label="Fold menu">◀</button>
          </div>
          {mode && mode !== "all" && (
            <button type="button" className="guide-all-modes" onClick={onAllModes}>
              ← All Modes
            </button>
          )}
          <div className="guide-cards">
            {GUIDE_CARDS.filter((card) => !mode || mode === "all" || card.id === mode).map((card) => (
              <button
                key={card.id}
                type="button"
                className={mode === card.id ? "active" : ""}
                style={{ borderLeftColor: card.color }}
                onClick={() => onChoose(card.id)}
              >
                <strong style={{ color: card.color }}>{card.title}</strong>
                <span>{card.blurb}</span>
              </button>
            ))}
          </div>
          <div className="guide-foot">
            <button type="button" onClick={onAllTools}>Skip to Full Map</button>
            <label>
              <input type="checkbox" checked={hideOnStartup} onChange={(event) => onHideOnStartup(event.target.checked)} />
              Don’t show on startup
            </label>
          </div>
        </aside>
      )}
    </>
  );
}
