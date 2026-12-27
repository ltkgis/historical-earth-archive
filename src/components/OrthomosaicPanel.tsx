"use client";

import { memo } from "react";
import type { MmeMap, MmeReviewGate } from "@/lib/mme-types";

const GROUPS: { gate: MmeReviewGate; label: string; badge?: string; tone?: "amber" | "red" }[] = [
  { gate: "public_safe", label: "Public-Ready" },
  { gate: "client_utility", label: "Client / Utility" },
  { gate: "private_personal_gpw", label: "Private Review — Personal / GPW", badge: "Private Review", tone: "amber" },
  { gate: "private_cultural_restricted", label: "Private Review — Cultural / Restricted", badge: "Restricted · Private Review", tone: "red" },
];

export const OrthomosaicPanel = memo(function OrthomosaicPanel({
  maps,
  gates,
  onToggleGate,
  selectedId,
  opacity,
  onOpacity,
  demMode,
  onDemMode,
  demOpacity,
  onDemOpacity,
  onSelect,
  privateIncluded,
}: {
  maps: MmeMap[];
  gates: Record<MmeReviewGate, boolean>;
  onToggleGate: (gate: MmeReviewGate) => void;
  selectedId: string | null;
  opacity: number;
  onOpacity: (value: number) => void;
  demMode: "rgb" | "dem" | "both";
  onDemMode: (mode: "rgb" | "dem" | "both") => void;
  demOpacity: number;
  onDemOpacity: (value: number) => void;
  onSelect: (map: MmeMap) => void;
  privateIncluded: boolean;
}) {
  const feet = (metres: number) => metres * 3.28084;
  const selected = maps.find((map) => map.map_id === selectedId) ?? null;
  return (
    <div className="mme-panel">
      <p className="help">Aerial orthomosaics from Maps Made Easy. Private review groups stay off until you turn them on.</p>
      {GROUPS.map((group) => {
        const rows = maps.filter((map) => map.review_gate === group.gate);
        if (!rows.length) return null;
        const privateGroup = group.gate === "private_personal_gpw" || group.gate === "private_cultural_restricted";
        return (
          <section key={group.gate} className={`mme-group ${privateGroup ? "is-private" : ""}`}>
            <label className="mme-gate">
              <input type="checkbox" checked={gates[group.gate]} onChange={() => onToggleGate(group.gate)} />
              <span>{group.label} ({rows.length})</span>
              {group.badge && <em className={`mme-badge ${group.tone}`}>{group.badge}</em>}
            </label>
            {privateGroup && <p className="help">Private Review Required. Off by default, and never part of a public export.</p>}
            {gates[group.gate] && (
              <ul className="mme-list">
                {rows.map((map) => (
                  <li key={map.map_id}>
                    <button type="button" className={selectedId === map.map_id ? "active" : ""} onClick={() => onSelect(map)}>
                      <strong>{map.title}</strong>
                      <span>{map.date_taken || "Date unknown"}{map.bounds ? "" : " · not georeferenced"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {!privateIncluded && <p className="help">This copy is showing the public-ready orthomosaics only.</p>}
      {selected && (
        <div className="mme-readout">
          <strong>{selected.title}</strong>
          <p className="help">{selected.date_taken || "Date unknown"} · {selected.source_images ?? "—"} source images</p>
          {selected.date_created && <p className="help">Processed {selected.date_created}</p>}
          {!selected.bounds && <p className="help">This mosaic has no map bounds, so it stays in the list only.</p>}
          {selected.has_dem && (
            <div className="chip-row">
              {([["rgb", "RGB Ortho"], ["dem", "Elevation DEM"], ["both", "Both"]] as const).map(([mode, label]) => (
                <button key={mode} type="button" className={`chip ${demMode === mode ? "on" : ""}`} onClick={() => onDemMode(mode)}>{label}</button>
              ))}
            </div>
          )}
          {demMode !== "dem" && (
            <label>RGB opacity
              <input type="range" min={0} max={100} value={Math.round(opacity * 100)} onChange={(event) => onOpacity(Number(event.target.value) / 100)} />
            </label>
          )}
          {selected.has_dem && demMode !== "rgb" && (
            <>
              <label>DEM opacity
                <input type="range" min={0} max={100} value={Math.round(demOpacity * 100)} onChange={(event) => onDemOpacity(Number(event.target.value) / 100)} />
              </label>
              {selected.dem_min_elev !== null && selected.dem_max_elev !== null && (
                <div className="dem-legend">
                  <i style={{ background: `linear-gradient(90deg, ${selected.dem_colormap.map((color) => `#${color}`).join(", ") || "#1d4ed8, #facc15, #dc2626"})` }} />
                  <span>{feet(selected.dem_min_elev).toFixed(0)} ft ({selected.dem_min_elev.toFixed(1)} m)</span>
                  <span>{feet(selected.dem_max_elev).toFixed(0)} ft ({selected.dem_max_elev.toFixed(1)} m)</span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
});
