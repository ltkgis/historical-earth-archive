import type { CustomMapPayload, MapMode } from "@/lib/custom-maps";
import stateStats from "@/lib/state-stats.json";

const STATE_CODES = ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];
const LABEL_NUDGE: Record<string, [number, number]> = {
  VT: [-10, -12],
  NH: [12, -8],
  MA: [22, 2],
  CT: [2, 12],
  RI: [16, 12],
  NJ: [12, 2],
  DE: [14, 0],
  MD: [10, 8],
};

type Ring = number[][];

function albers(lon: number, lat: number, lon0: number, lat0: number, lat1: number, lat2: number) {
  const rad = Math.PI / 180;
  const phi = lat * rad;
  const lam = lon * rad;
  const phi0 = lat0 * rad;
  const lam0 = lon0 * rad;
  const phi1 = lat1 * rad;
  const phi2 = lat2 * rad;
  const n = 0.5 * (Math.sin(phi1) + Math.sin(phi2));
  const c = Math.cos(phi1) ** 2 + 2 * n * Math.sin(phi1);
  const rho0 = Math.sqrt(Math.max(0, c - 2 * n * Math.sin(phi0))) / n;
  const rho = Math.sqrt(Math.max(0, c - 2 * n * Math.sin(phi))) / n;
  const theta = n * (lam - lam0);
  return [rho * Math.sin(theta), rho0 - rho * Math.cos(theta)] as const;
}

function ringsOf(geometry: GeoJSON.Geometry | null): Ring[] {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return geometry.coordinates as Ring[];
  if (geometry.type === "MultiPolygon") return geometry.coordinates.flat() as Ring[];
  return [];
}

function projectRing(ring: Ring, kind: "lower" | "alaska" | "hawaii") {
  return ring.map(([lon, lat]) => {
    if (kind === "alaska") {
      const [x, y] = albers(lon > 0 ? lon - 360 : lon, lat, -154, 60, 55, 65);
      return [x * 0.38, y * 0.38] as const;
    }
    if (kind === "hawaii") {
      const [x, y] = albers(lon, lat, -157, 20.5, 8, 18);
      return [x, y] as const;
    }
    return albers(lon, lat, -96, 37.5, 29.5, 45.5);
  });
}

function boundsOf(points: (readonly [number, number])[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY };
}

function fit(points: (readonly [number, number])[], box: { x: number; y: number; w: number; h: number }) {
  const bounds = boundsOf(points);
  const scale = Math.min(box.w / Math.max(0.0001, bounds.maxX - bounds.minX), box.h / Math.max(0.0001, bounds.maxY - bounds.minY));
  const ox = box.x + (box.w - (bounds.maxX - bounds.minX) * scale) / 2;
  const oy = box.y + (box.h - (bounds.maxY - bounds.minY) * scale) / 2;
  return ([x, y]: readonly [number, number]) => [ox + (x - bounds.minX) * scale, oy + (bounds.maxY - y) * scale] as const;
}

function luminance(hex: string) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) || 0;
  const g = parseInt(value.slice(2, 4), 16) || 0;
  const b = parseInt(value.slice(4, 6), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function rampColor(value: number, min: number, max: number, ramp: [string, string]) {
  const t = max === min ? 0.5 : Math.min(1, Math.max(0, (value - min) / (max - min)));
  const parse = (hex: string) => [0, 2, 4].map((index) => parseInt(hex.replace("#", "").slice(index, index + 2), 16) || 0);
  const a = parse(ramp[0]);
  const b = parse(ramp[1]);
  const mix = a.map((channel, index) => Math.round(channel + (b[index] - channel) * t));
  return `#${mix.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

async function loadStates() {
  const response = await fetch("/data/cb_2023_us_state_5m.geojson");
  if (!response.ok) throw new Error("State boundaries are unavailable.");
  return response.json() as Promise<GeoJSON.FeatureCollection>;
}

function paintedValue(feature: GeoJSON.Feature, payload: CustomMapPayload) {
  const props = feature.properties ?? {};
  const keys = [props.STUSPS, props.STUSAB, props.GEOID, props.NAME, props.name, props.id].filter(Boolean).map(String);
  for (const key of keys) {
    if (payload.painted[key]) return payload.painted[key];
  }
  return null;
}

function fillForPaint(value: string | null, payload: CustomMapPayload) {
  if (!value) return null;
  if (value.startsWith("#")) return value;
  return payload.categories.find((entry) => entry.id === value)?.color ?? null;
}

export async function renderPosterCard(options: {
  title: string;
  payload: CustomMapPayload;
  mode: MapMode;
  regions: GeoJSON.FeatureCollection | null;
}) {
  const states = await loadStates();
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the poster.");
  ctx.fillStyle = "#FDF3E4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1b1712";
  ctx.font = "700 64px Palatino, 'Palatino Linotype', serif";
  ctx.textAlign = "center";
  ctx.fillText(options.title || "Where I've Been", 800, 92);

  const features = states.features.filter((feature) => STATE_CODES.includes(String(feature.properties?.STUSPS ?? "")));
  const groups = {
    lower: features.filter((feature) => !["AK", "HI"].includes(String(feature.properties?.STUSPS))),
    alaska: features.filter((feature) => feature.properties?.STUSPS === "AK"),
    hawaii: features.filter((feature) => feature.properties?.STUSPS === "HI"),
  };
  const boxes = {
    lower: { x: 180, y: 130, w: 1280, h: 680 },
    alaska: { x: 70, y: 620, w: 280, h: 200 },
    hawaii: { x: 300, y: 700, w: 220, h: 140 },
  };

  const choroplethValues = new Map<string, number>();
  if (options.mode === "choropleth") {
    const rows = stateStats as { usps: string; population: number; density: number; medianAge: number; nationalParks: number }[];
    for (const row of rows) {
      const value = options.payload.preset === "density" ? row.density : options.payload.preset === "medianAge" ? row.medianAge : options.payload.preset === "parks" ? row.nationalParks : row.population;
      choroplethValues.set(row.usps, value);
    }
  }
  const values = [...choroplethValues.values()];
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;

  for (const kind of ["lower", "alaska", "hawaii"] as const) {
    const projected = groups[kind].flatMap((feature) => ringsOf(feature.geometry).flatMap((ring) => projectRing(ring, kind)));
    if (!projected.length) continue;
    const place = fit(projected, boxes[kind]);
    for (const feature of groups[kind]) {
      const code = String(feature.properties?.STUSPS ?? "");
      const painted = fillForPaint(paintedValue(feature, options.payload), options.payload);
      let fill = "#F3E2C4";
      if (options.mode === "choropleth") fill = rampColor(choroplethValues.get(code) ?? 0, min, max, options.payload.ramp);
      else if (painted) fill = painted;
      ctx.beginPath();
      const labelPoints: [number, number][] = [];
      for (const ring of ringsOf(feature.geometry)) {
        const points = projectRing(ring, kind).map(place);
        points.forEach(([x, y], index) => {
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          labelPoints.push([x, y]);
        });
        ctx.closePath();
      }
      ctx.fillStyle = fill;
      ctx.fill("evenodd");
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (!labelPoints.length) continue;
      const cx = labelPoints.reduce((sum, point) => sum + point[0], 0) / labelPoints.length;
      const cy = labelPoints.reduce((sum, point) => sum + point[1], 0) / labelPoints.length;
      const nudge = LABEL_NUDGE[code] ?? [0, 0];
      ctx.fillStyle = luminance(fill) < 150 ? "#ffffff" : "#1b1712";
      ctx.font = LABEL_NUDGE[code] ? "700 12px Palatino, serif" : "700 16px Palatino, serif";
      ctx.textAlign = "center";
      ctx.fillText(code, cx + nudge[0], cy + 5 + nudge[1]);
    }
  }

  const paintedStates = STATE_CODES.filter((code) => {
    const feature = features.find((entry) => entry.properties?.STUSPS === code);
    return feature ? Boolean(paintedValue(feature, options.payload)) : false;
  });
  const cards = options.payload.categories.slice(0, 2).map((category) => {
    const count = STATE_CODES.filter((code) => {
      const feature = features.find((entry) => entry.properties?.STUSPS === code);
      const value = feature ? paintedValue(feature, options.payload) : null;
      return value === category.id || value === category.color;
    }).length;
    return { value: options.payload.geography === "states" || options.mode === "choropleth" ? `${count}/50` : String(count), label: category.label.toUpperCase() };
  });
  if (options.mode === "pins") {
    cards[0] = { value: String(options.payload.pins.length), label: "PINS" };
  }
  if (options.payload.geography !== "states" && options.mode === "regions") {
    cards[0] = { value: String(Object.keys(options.payload.painted).length), label: options.payload.geography === "counties" ? "COUNTIES" : "COUNTRIES" };
  }
  const complete = Math.round((paintedStates.length / 50) * 100);
  cards.push({ value: `${complete}%`, label: "COMPLETE" });
  while (cards.length < 3) cards.push({ value: "0", label: "SELECTED" });

  cards.slice(0, 3).forEach((card, index) => {
    const x = 140 + index * 460;
    const y = 900;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, x, y, 400, 150, 22);
    ctx.fill();
    ctx.fillStyle = "#1b1712";
    ctx.textAlign = "center";
    ctx.font = "700 52px Palatino, serif";
    ctx.fillText(card.value, x + 200, y + 78);
    ctx.font = "700 22px Palatino, serif";
    ctx.fillText(card.label, x + 200, y + 118);
  });

  ctx.fillStyle = "#1b1712";
  ctx.font = "700 26px Palatino, serif";
  ctx.fillText("Make yours at Historical Earth Archive", 800, 1100);
  ctx.font = "18px Palatino, serif";
  ctx.fillStyle = "#4a4338";
  ctx.fillText("historical-earth-archive.apps.grok.bot · Free interactive travel & story map · share, save, track", 800, 1134);
  return canvas;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function exportPosterCard(options: {
  title: string;
  payload: CustomMapPayload;
  mode: MapMode;
  regions: GeoJSON.FeatureCollection | null;
  preview?: boolean;
}) {
  const canvas = await renderPosterCard(options);
  if (options.preview) {
    const existing = document.querySelector(".poster-preview");
    existing?.remove();
    const dialog = document.createElement("div");
    dialog.className = "poster-preview";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", "Poster preview");
    const image = document.createElement("img");
    image.alt = options.title || "Poster preview";
    image.src = canvas.toDataURL("image/png");
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.onclick = () => dialog.remove();
    const frame = document.createElement("div");
    frame.className = "poster-preview-frame";
    frame.append(close, image);
    dialog.append(frame);
    dialog.onclick = (event) => { if (event.target === dialog) dialog.remove(); };
    document.body.append(dialog);
    return;
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG export failed");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${(options.title || "where-ive-been").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
  link.click();
  URL.revokeObjectURL(url);
}
