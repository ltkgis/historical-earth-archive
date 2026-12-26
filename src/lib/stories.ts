import type { MediaItem, RelatedPlace } from "./types";

export function isSubstackStory(item: MediaItem) {
  const haystack = `${item.source_url ?? ""} ${item.contributor_handle ?? ""} ${item.collection_name ?? ""}`.toLowerCase();
  return (item.media_type === "story" || item.culture_kind === "story") && haystack.includes("substack");
}

export function isArticleStory(item: MediaItem) {
  const haystack = `${item.source_url ?? ""} ${item.contributor_handle ?? ""} ${item.collection_name ?? ""}`.toLowerCase();
  return (item.media_type === "story" || item.culture_kind === "story") && (haystack.includes("@ltkak") || haystack.includes("x.com/ltkak") || haystack.includes("x articles"));
}

export function isStoryMapItem(item: MediaItem) {
  return isSubstackStory(item) || isArticleStory(item);
}

export function storySourceLabel(item: MediaItem) {
  if (isSubstackStory(item)) return "Read the original on Substack";
  if (isArticleStory(item)) return "Read the original X Article";
  return "Original source";
}

export function storyText(item: MediaItem) {
  const parts = [item.description, item.excerpt].filter((value): value is string => Boolean(value && value.trim()));
  return [...new Set(parts)];
}

export type StoryStop = RelatedPlace & { index: number };

export function storyStops(item: MediaItem): StoryStop[] {
  if (item.related_places.length) {
    return item.related_places.map((place, index) => ({ ...place, index }));
  }
  if (item.lat !== null && item.lon !== null) {
    return [{ name: item.title, lat: item.lat, lng: item.lon, snippet: item.excerpt || item.description || item.title, index: 0 }];
  }
  return [];
}

export function storyRoute(item: MediaItem): [number, number][] {
  if (item.route_coords && item.route_coords.length >= 2) return item.route_coords;
  return storyStops(item).map((stop) => [stop.lng, stop.lat]);
}

export function storyIntro(item: MediaItem) {
  return storyText(item);
}

export function spreadStoryStops<T extends { lat: number; lng: number }>(stops: T[]): T[] {
  const groups = new Map<string, number[]>();
  stops.forEach((stop, index) => {
    const key = `${stop.lat.toFixed(5)},${stop.lng.toFixed(5)}`;
    groups.set(key, [...(groups.get(key) ?? []), index]);
  });
  return stops.map((stop, index) => {
    const group = groups.get(`${stop.lat.toFixed(5)},${stop.lng.toFixed(5)}`) ?? [index];
    if (group.length < 2) return stop;
    const slot = group.indexOf(index);
    const angle = (slot / group.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 0.00016 + Math.min(group.length, 8) * 0.000012;
    const lat = stop.lat + Math.sin(angle) * radius;
    const lng = stop.lng + (Math.cos(angle) * radius) / Math.max(0.2, Math.cos((stop.lat * Math.PI) / 180));
    return { ...stop, lat, lng };
  });
}

export function storyStopZoom(stops: { lat: number; lng: number }[], index: number) {
  const stop = stops[index];
  if (!stop || stops.length < 2) return 14.6;
  let nearest = Infinity;
  for (let i = 0; i < stops.length; i += 1) {
    if (i === index) continue;
    const other = stops[i];
    const dLat = stop.lat - other.lat;
    const dLng = (stop.lng - other.lng) * Math.cos((stop.lat * Math.PI) / 180);
    nearest = Math.min(nearest, Math.hypot(dLat, dLng));
  }
  if (nearest < 0.03) return 15.4;
  if (nearest < 0.25) return 13.2;
  return 10.4;
}
