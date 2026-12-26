import roku from "@/data/roku_area_events.json";
import { eventTypeOf, type CommunityEvent } from "@/lib/events";
import { isBlockedPlace, locatePlace } from "@/lib/event-places";

type RokuItem = {
  date: string;
  end_date?: string;
  time?: string;
  title: string;
  type: string;
  subtype?: string;
  confidence?: "confirmed" | "annual-estimated";
  place: string;
};

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

export function loadRokuEvents(): CommunityEvent[] {
  const items = (roku as { schema: number; items: RokuItem[] }).items ?? [];
  return items.flatMap((item, index) => {
    const place = item.place?.trim() ?? "";
    if (!item.date || !item.title || isBlockedPlace(`${item.title} ${place}`)) return [];
    const point = locatePlace(place);
    if (!point) return [];
    const end = item.end_date && item.end_date !== item.date ? item.end_date : undefined;
    return [{
      id: `roku-${item.date}-${slug(item.title)}-${index}`,
      title: item.title,
      date: item.date,
      end_date: end,
      time: item.time,
      type: eventTypeOf(item.type),
      subtype: item.subtype,
      confidence: item.confidence,
      place,
      starts_at: `${item.date}T12:00:00.000Z`,
      ends_at: end ? `${end}T12:00:00.000Z` : null,
      lat: point.lat,
      lon: point.lon,
      venue: place,
      category: eventTypeOf(item.type),
      description: [item.time, item.subtype, item.confidence].filter(Boolean).join(" · ") || null,
      url: null,
      source: "Cloudcroft area events",
    }];
  });
}

export function normalizeCommunityEvent(row: {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  lat: number;
  lon: number;
  venue: string | null;
  category: string | null;
  description: string | null;
  url: string | null;
  source: string | null;
}): CommunityEvent | null {
  const place = row.venue?.trim() || "Cloudcroft";
  if (isBlockedPlace(`${row.title} ${place} ${row.description ?? ""}`)) return null;
  const date = row.starts_at.slice(0, 10);
  const end = row.ends_at ? row.ends_at.slice(0, 10) : undefined;
  return {
    ...row,
    date,
    end_date: end && end !== date ? end : undefined,
    time: new Date(row.starts_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
    type: eventTypeOf(row.category),
    place,
  };
}
