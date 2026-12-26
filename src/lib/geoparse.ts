import { rateLimit } from "./rate-limit";

export type PlaceCandidate = {
  name: string;
  lat: number;
  lng: number;
  snippet: string;
};

const PLACE_RE = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\b/g;
const STOP = new Set([
  "The", "This", "That", "There", "Then", "When", "Where", "What", "With", "From", "Into", "After",
  "Before", "About", "Story", "Article", "Photo", "Video", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday", "January", "February", "March", "April", "June",
  "July", "August", "September", "October", "November", "December",
]);

let nominatimChain = Promise.resolve();

function politeNominatim<T>(fn: () => Promise<T>): Promise<T> {
  const run = nominatimChain.then(fn, fn);
  nominatimChain = run.then(
    () => new Promise((resolve) => setTimeout(resolve, 1100)),
    () => new Promise((resolve) => setTimeout(resolve, 1100)),
  );
  return run;
}

function sentenceFor(text: string, name: string): string {
  const parts = text.split(/(?<=[.!?])\s+/);
  return (parts.find((part) => part.includes(name)) ?? text).slice(0, 220);
}

export function extractPlaceNames(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(PLACE_RE)) {
    const name = match[1]?.trim();
    if (!name || STOP.has(name) || name.length < 4) continue;
    found.add(name);
    if (found.size >= 8) break;
  }
  return [...found];
}

export async function fetchPublicText(url: string): Promise<string> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") throw new Error("Only https article URLs can be scanned.");
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    throw new Error("That article URL is not a public page.");
  }
  const response = await fetch(parsed, {
    headers: { "User-Agent": "HistoricalEarthArchive/1.0 (location scan)" },
    redirect: "manual",
  });
  if (response.status >= 300 && response.status < 400) {
    throw new Error("Article URLs that redirect cannot be scanned. Paste the article text instead.");
  }
  if (!response.ok) throw new Error("Could not fetch that article URL.");
  const html = await response.text();
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 12000);
}

export async function geocodeName(name: string): Promise<{ lat: number; lng: number } | null> {
  return politeNominatim(async () => {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(name)}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (location scan)" },
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as { lat?: string; lon?: string }[];
    const lat = Number(rows[0]?.lat);
    const lng = Number(rows[0]?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  });
}

export async function scanLocations(text: string): Promise<PlaceCandidate[]> {
  const names = extractPlaceNames(text);
  const places: PlaceCandidate[] = [];
  for (const name of names) {
    const point = await geocodeName(name);
    if (!point) continue;
    places.push({ name, lat: point.lat, lng: point.lng, snippet: sentenceFor(text, name) });
  }
  return places;
}

export function limitGeoparse(request: Request): Response | null {
  return rateLimit(request, "geoparse", 6, 60_000);
}
