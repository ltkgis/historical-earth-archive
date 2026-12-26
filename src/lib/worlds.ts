export const WORLDS = [
  "earth",
  "moon",
  "mars",
  "sky",
  "mercury",
  "venus",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
  "ceres",
  "titan",
  "europa",
  "vesta",
  "bennu",
  "ryugu",
] as const;

export type WorldId = (typeof WORLDS)[number];

export type SkySurvey = "mellinger" | "dss2" | "2mass";

export const PRIMARY_WORLDS: { id: WorldId; label: string }[] = [
  { id: "earth", label: "Earth" },
  { id: "moon", label: "Moon" },
  { id: "mars", label: "Mars" },
  { id: "sky", label: "Sky (Universe)" },
];

export const MORE_WORLDS: { id: WorldId; label: string }[] = [
  { id: "mercury", label: "Mercury" },
  { id: "venus", label: "Venus" },
  { id: "jupiter", label: "Jupiter" },
  { id: "saturn", label: "Saturn" },
  { id: "uranus", label: "Uranus" },
  { id: "neptune", label: "Neptune" },
  { id: "pluto", label: "Pluto" },
  { id: "ceres", label: "Ceres" },
  { id: "titan", label: "Titan" },
  { id: "europa", label: "Europa" },
  { id: "vesta", label: "Vesta" },
  { id: "bennu", label: "Bennu" },
  { id: "ryugu", label: "Ryugu" },
];

export const WORLD_LABELS: Record<WorldId, string> = Object.fromEntries(
  [...PRIMARY_WORLDS, ...MORE_WORLDS].map((item) => [item.id, item.label]),
) as Record<WorldId, string>;

export const WORLD_CAMERAS: Record<WorldId, { center: [number, number]; zoom: number }> = {
  earth: { center: [10, 24], zoom: 1.6 },
  moon: { center: [23.47, 0.67], zoom: 1.2 },
  mars: { center: [77.58, 18.38], zoom: 1.2 },
  sky: { center: [40, 8], zoom: 1.05 },
  mercury: { center: [162.7, 30.5], zoom: 1.2 },
  venus: { center: [3.3, 65.2], zoom: 1.2 },
  jupiter: { center: [0, -22], zoom: 1.2 },
  saturn: { center: [0, 28], zoom: 0.95 },
  uranus: { center: [0, 0], zoom: 1.2 },
  neptune: { center: [0, -22], zoom: 1.2 },
  pluto: { center: [180, 24], zoom: 1.2 },
  ceres: { center: [-120.7, 19.82], zoom: 1.2 },
  titan: { center: [167.66, -10.57], zoom: 1.2 },
  europa: { center: [-87, 9], zoom: 1.2 },
  vesta: { center: [0, -42], zoom: 1.2 },
  bennu: { center: [0, 56], zoom: 1.2 },
  ryugu: { center: [0, 0], zoom: 1.2 },
};

export const SUNSPOT_BYWAY = {
  name: "Sunspot Scale-Model Solar System",
  center: [-105.79, 32.87] as [number, number],
  zoom: 10.2,
};

export function isWorldId(value: unknown): value is WorldId {
  return typeof value === "string" && (WORLDS as readonly string[]).includes(value);
}

export function parseWorld(value: unknown, fallback: WorldId = "earth"): WorldId {
  return isWorldId(value) ? value : fallback;
}

export function worldLabel(world: string | null | undefined): string {
  return isWorldId(world) ? WORLD_LABELS[world] : WORLD_LABELS.earth;
}

export function raFromLon(lon: number): number {
  return lon < 0 ? lon + 360 : lon;
}

export function lonFromRa(ra: number): number {
  const wrapped = ((ra % 360) + 360) % 360;
  return wrapped > 180 ? wrapped - 360 : wrapped;
}

export function formatWorldCoords(world: string | null | undefined, lat: number | null, lon: number | null): string {
  if (lat === null || lon === null) return "—";
  if (world === "sky") {
    return `RA ${raFromLon(lon).toFixed(2)}°, Dec ${lat >= 0 ? "+" : ""}${lat.toFixed(2)}°`;
  }
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`;
}
