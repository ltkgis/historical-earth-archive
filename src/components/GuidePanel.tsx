"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type GuideMode = "explore" | "upload" | "songs" | "stories" | "gis" | "worlds" | "studio" | "events";
export type GuidePath = "study" | "fun";

export const GUIDE_CARDS: { id: GuideMode; title: string; blurb: string; color: string; path: GuidePath }[] = [
  { id: "explore", path: "study", title: "Explore Historical Photos & Videos", blurb: "Timeline, media filters, clustered pins, and the contributor drawer.", color: "#D97706" },
  { id: "gis", path: "study", title: "Historic Maps, LiDAR & GIS Analysis", blurb: "Historic topos, LiDAR, Then & Now, orthomosaics, drone flights, and raster vs. vector.", color: "#2563EB" },
  { id: "upload", path: "study", title: "Upload a Photo, Video, or Story", blurb: "A short wizard for photos, video, stories, or a Matterport walkthrough.", color: "#059669" },
  { id: "worlds", path: "study", title: "Explore Moon, Mars & Deep Sky", blurb: "Planetary globes, rover and Apollo tracks, and Milky Way pins.", color: "#4F46E5" },
  { id: "songs", path: "fun", title: "Play Songs & See Their Locations", blurb: "Song pins, lyric stops, Songs That Made You, and the player.", color: "#7C3AED" },
  { id: "stories", path: "fun", title: "Read Stories, Novels & Articles", blurb: "Struthers, LTKAK articles, Substack, and literary routes.", color: "#15803D" },
  { id: "studio", path: "fun", title: "Create My Own Map (Share to X)", blurb: "Paint where you have lived, worked, or visited, then share a permalink.", color: "#E11D48" },
  { id: "events", path: "fun", title: "Local Events & Pull-Up Calendar", blurb: "Cloudcroft and Sacramento Mountains events, synced with map pins.", color: "#0D9488" },
];

export function guideColor(mode: GuideMode | "all" | null) {
  return GUIDE_CARDS.find((card) => card.id === mode)?.color ?? "#1b1712";
}

export function MastheadCardButton({
  card,
  active,
  onClick,
}: {
  card: (typeof GUIDE_CARDS)[number];
  active?: boolean;
  onClick: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [tip, setTip] = useState<{ left: number; top: number } | null>(null);

  const showTip = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(240, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setTip({ left, top: rect.bottom + 6 });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title={`${card.title}. ${card.blurb}`}
        aria-pressed={!!active}
        className={active ? "active" : ""}
        data-card-id={card.id}
        style={{ borderLeftColor: card.color, boxShadow: active ? `inset 0 0 0 2px ${card.color}` : undefined }}
        onMouseEnter={showTip}
        onMouseLeave={() => setTip(null)}
        onFocus={showTip}
        onBlur={() => setTip(null)}
        onClick={() => {
          setTip(null);
          onClick();
        }}
      >
        <strong style={{ color: card.color }}>{card.title}</strong>
      </button>
      {tip && typeof document !== "undefined" && createPortal(
        <div className="masthead-card-tip" role="tooltip" style={{ left: tip.left, top: tip.top }}>
          <strong style={{ color: card.color }}>{card.title}</strong>
          <span>{card.blurb}</span>
        </div>,
        document.body,
      )}
    </>
  );
}

export function MastheadPillRow({
  path,
  activeId,
  open,
  onChoose,
}: {
  path: GuidePath;
  activeId: GuideMode | "all" | null;
  open: boolean;
  onChoose: (id: GuideMode) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const prevRects = useRef(new Map<string, DOMRect>());
  const cards = useMemo(() => GUIDE_CARDS.filter((card) => card.path === path), [path]);
  const activeHere = cards.some((card) => card.id === activeId) ? activeId : null;
  const ordered = useMemo(() => {
    if (!activeHere || activeHere === "all") return cards;
    const active = cards.find((card) => card.id === activeHere);
    if (!active) return cards;
    const rest = cards.filter((card) => card.id !== activeHere);
    return path === "study" ? [active, ...rest] : [...rest, active];
  }, [activeHere, cards, path]);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || window.innerWidth < 769) {
      prevRects.current = new Map();
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const buttons = [...row.querySelectorAll<HTMLButtonElement>("button[data-card-id]")];
    const next = new Map<string, DOMRect>();
    for (const button of buttons) {
      const id = button.dataset.cardId;
      if (!id) continue;
      const rect = button.getBoundingClientRect();
      next.set(id, rect);
      const prev = prevRects.current.get(id);
      if (!prev || reduce) continue;
      const dx = prev.left - rect.left;
      const dy = prev.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      button.style.transition = "none";
      button.style.transform = `translate(${dx}px, ${dy}px)`;
      requestAnimationFrame(() => {
        button.style.transition = "transform 250ms ease";
        button.style.transform = "translate(0px, 0px)";
      });
    }
    prevRects.current = next;
  }, [ordered, activeHere]);

  return (
    <div ref={rowRef} className={`masthead-cards ${path} ${open ? "" : "is-off"} ${activeHere ? "has-active" : ""}`} aria-hidden={!open}>
      {ordered.map((card) => (
        <MastheadCardButton key={card.id} card={card} active={activeHere === card.id} onClick={() => onChoose(card.id)} />
      ))}
    </div>
  );
}

export function GuidePanel({
  studyOpen,
  funOpen,
  mode,
  hideOnStartup,
  onChoose,
  onHideOnStartup,
  onAllTools,
}: {
  studyOpen: boolean;
  funOpen: boolean;
  mode: GuideMode | "all" | null;
  hideOnStartup: boolean;
  onChoose: (mode: GuideMode) => void;
  onHideOnStartup: (value: boolean) => void;
  onAllTools: () => void;
}) {
  if (!studyOpen && !funOpen) return null;
  return (
    <>
      {studyOpen && (
        <aside className="guide-panel guide-side guide-side-study" aria-label="Study Maps">
          <h2>Study Maps</h2>
          <GuideCards path="study" mode={mode} onChoose={onChoose} />
          <GuideFoot hideOnStartup={hideOnStartup} onHideOnStartup={onHideOnStartup} onAllTools={onAllTools} />
        </aside>
      )}
      {funOpen && (
        <aside className="guide-panel guide-side guide-side-fun" aria-label="Have Fun">
          <h2>Have Fun</h2>
          <GuideCards path="fun" mode={mode} onChoose={onChoose} />
          {!studyOpen && <GuideFoot hideOnStartup={hideOnStartup} onHideOnStartup={onHideOnStartup} onAllTools={onAllTools} />}
        </aside>
      )}
    </>
  );
}

function GuideCards({ path, mode, onChoose }: { path: GuidePath; mode: GuideMode | "all" | null; onChoose: (mode: GuideMode) => void }) {
  return (
    <div className="guide-cards guide-cards-large">
      {GUIDE_CARDS.filter((card) => card.path === path).map((card) => (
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
  );
}

function GuideFoot({
  hideOnStartup,
  onHideOnStartup,
  onAllTools,
}: {
  hideOnStartup: boolean;
  onHideOnStartup: (value: boolean) => void;
  onAllTools: () => void;
}) {
  return (
    <div className="guide-foot">
      <button type="button" onClick={onAllTools}>Skip to Full Map</button>
      <label>
        <input type="checkbox" checked={hideOnStartup} onChange={(event) => onHideOnStartup(event.target.checked)} />
        Don’t show on startup
      </label>
    </div>
  );
}
