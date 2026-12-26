import { lookup } from "node:dns/promises";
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

const GEO_RE = /\b([A-Z][\w'’]+(?:\s+[A-Z][\w'’]+){0,4}\s+(?:Street|St\.?|Road|Rd\.?|Avenue|Ave\.?|Boulevard|Blvd\.?|Drive|Dr\.?|Lane|Ln\.?|Park|Bridge|Church|Creek|River|School|Depot|Mill|Theater|Theatre|Cemetery))\b/g;
const TOWN_RE = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?),\s*([A-Z]{2}|Ohio|Pennsylvania|New Mexico)\b/g;

export function extractPlaceNames(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(GEO_RE)) {
    const name = match[1]?.replace(/\s+/g, " ").trim();
    if (name) found.add(name);
    if (found.size >= 10) break;
  }
  for (const match of text.matchAll(TOWN_RE)) {
    found.add(`${match[1]}, ${match[2]}`);
    if (found.size >= 10) break;
  }
  for (const match of text.matchAll(PLACE_RE)) {
    const name = match[1]?.trim();
    if (!name || STOP.has(name) || name.length < 4) continue;
    found.add(name);
    if (found.size >= 10) break;
  }
  return [...found];
}

export function detectRegion(text: string) {
  const town = text.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?),\s*(OH|Ohio|PA|Pennsylvania|NM|New Mexico)\b/);
  if (town) return `${town[1]}, ${town[2]}`;
  const city = text.match(/\b(Struthers|Youngstown|Cloudcroft|Cleveland|Pittsburgh)\b/);
  return city?.[1] ?? "";
}

function isPrivateAddress(address: string) {
  const ip = address.toLowerCase();
  if (ip === "::1" || ip === "0.0.0.0" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.") || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateAddress(mapped[1]);
  const parts = ip.split(".").map(Number);
  if (parts.length === 4 && parts.every((part) => Number.isInteger(part))) {
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    if (parts[0] === 0 || parts[0] >= 224) return true;
  }
  return false;
}

export async function fetchPublicText(url: string): Promise<string> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") throw new Error("Only https article URLs can be scanned.");
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost") ||
    host.includes(":") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host === "metadata.google.internal"
  ) {
    throw new Error("That article URL is not a public page.");
  }
  const addresses = await lookup(host, { all: true });
  if (!addresses.length || addresses.some((entry) => isPrivateAddress(entry.address))) {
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

export async function geocodeName(name: string, region = ""): Promise<{ lat: number; lng: number; label: string } | null> {
  return politeNominatim(async () => {
    const query = region && !name.toLowerCase().includes(region.toLowerCase()) ? `${name}, ${region}` : name;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (location scan)" },
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as { lat?: string; lon?: string; display_name?: string }[];
    const lat = Number(rows[0]?.lat);
    const lng = Number(rows[0]?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, label: rows[0]?.display_name ?? "" };
  });
}

export async function scanLocations(text: string): Promise<(PlaceCandidate & { confidence: "high" | "medium" })[]> {
  const names = extractPlaceNames(text).slice(0, 8);
  const region = detectRegion(text);
  const places: (PlaceCandidate & { confidence: "high" | "medium" })[] = [];
  for (const name of names) {
    const point = await geocodeName(name, region);
    if (!point) continue;
    const label = point.label.toLowerCase();
    const confidence = label.includes(name.split(",")[0].toLowerCase()) && (!region || label.includes(region.split(",")[0].toLowerCase()))
      ? "high"
      : "medium";
    places.push({ name, lat: point.lat, lng: point.lng, snippet: sentenceFor(text, name), confidence });
  }
  return places;
}

export function limitGeoparse(request: Request): Response | null {
  return rateLimit(request, "geoparse", 6, 60_000);
}
