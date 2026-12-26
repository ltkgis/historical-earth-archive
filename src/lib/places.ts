import type { RelatedPlace } from "./types";

export function parseRelatedPlaces(value: unknown): RelatedPlace[] {
  let raw = value;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!text) return [];
    try {
      raw = JSON.parse(text);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const places: RelatedPlace[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim() : "";
    const lat = Number(row.lat);
    const lng = Number(row.lng ?? row.lon);
    const snippet = typeof row.snippet === "string" ? row.snippet.replace(/<[^>]*>/g, "").trim() : "";
    const confidence = row.confidence === "high" || row.confidence === "medium" || row.confidence === "needs-check"
      ? row.confidence
      : undefined;
    const note = typeof row.note === "string" ? row.note.replace(/<[^>]*>/g, "").trim() : "";
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
    places.push({ name, lat, lng, snippet, ...(confidence ? { confidence } : {}), ...(note ? { note } : {}) });
  }
  return places;
}
