import type { MediaItem, RelatedPlace } from "./types";

export function isSubstackStory(item: MediaItem) {
  const haystack = `${item.source_url ?? ""} ${item.contributor_handle ?? ""} ${item.collection_name ?? ""}`.toLowerCase();
  return (item.media_type === "story" || item.culture_kind === "story") && haystack.includes("substack");
}

export function isArticleStory(item: MediaItem) {
  const haystack = `${item.source_url ?? ""} ${item.contributor_handle ?? ""} ${item.collection_name ?? ""}`.toLowerCase();
  return (item.media_type === "story" || item.culture_kind === "story") && (haystack.includes("@ltkak") || haystack.includes("x.com/ltkak") || haystack.includes("x articles"));
}

export function isBookItem(item: MediaItem) {
  return item.media_type === "novel" || item.culture_kind === "novel" || Boolean(item.gutenberg_url);
}

export function isStoryMapItem(item: MediaItem) {
  return isSubstackStory(item) || isArticleStory(item) || isBookItem(item);
}

export function storyReadLabel(item: MediaItem) {
  return isBookItem(item) ? "Read in StoryMap Viewer" : "Read Full StoryMap";
}

export function bookAuthor(item: MediaItem) {
  const known: Record<string, string> = {
    "novel-huck-finn": "Mark Twain",
    "novel-call-of-the-wild": "Jack London",
    "novel-around-the-world": "Jules Verne",
  };
  if (known[item.id]) return known[item.id];
  if (item.contributor_name && item.contributor_name !== "Historical Earth Archive") return item.contributor_name;
  return "Author unknown";
}

export function bookRegionEra(item: MediaItem) {
  const region = item.related_places[0]?.name || item.collection_name || "Place linked";
  const era = item.date_label || (item.capture_year ? String(item.capture_year) : "Year unknown");
  return `${region} · ${era}`;
}

export function storySourceLabel(item: MediaItem) {
  if (isSubstackStory(item) || isArticleStory(item) || isBookItem(item)) return "Original source ↗";
  return "Original source ↗";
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
  if (!stop || stops.length < 2) return 16.2;
  const next = stops[index + 1] ?? stops[index - 1];
  if (!next) return 16.2;
  const dLat = stop.lat - next.lat;
  const dLng = (stop.lng - next.lng) * Math.cos((stop.lat * Math.PI) / 180);
  const hop = Math.hypot(dLat, dLng);
  if (hop < 0.02) return 16.5;
  if (hop < 0.12) return 16.2;
  return 16.0;
}

export function storyBearing(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const east = (to.lng - from.lng) * Math.cos((from.lat * Math.PI) / 180);
  const north = to.lat - from.lat;
  return (Math.atan2(east, north) * 180) / Math.PI;
}

export function storyFollowBearing(stops: { lat: number; lng: number }[], index: number) {
  const stop = stops[index];
  if (!stop) return 0;
  const next = stops[index + 1];
  if (next) return storyBearing(stop, next);
  const prev = stops[index - 1];
  if (prev) return storyBearing(prev, stop);
  return 0;
}

export function splitStoryRoute(route: [number, number][], stops: { lat: number; lng: number }[], active: number) {
  if (route.length < 2) return { traveled: [] as [number, number][], upcoming: route };
  const stop = stops[active];
  if (!stop) return { traveled: [] as [number, number][], upcoming: route };
  let cut = 0;
  let best = Infinity;
  route.forEach((coord, index) => {
    const dLat = coord[1] - stop.lat;
    const dLng = (coord[0] - stop.lng) * Math.cos((stop.lat * Math.PI) / 180);
    const dist = Math.hypot(dLat, dLng);
    if (dist < best) {
      best = dist;
      cut = index;
    }
  });
  return {
    traveled: route.slice(0, Math.max(cut + 1, 1)),
    upcoming: route.slice(cut),
  };
}
