export const EVENT_TYPES = ["festival", "music", "market", "arts", "outdoors", "holiday", "school", "sports", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_COLORS: Record<EventType, string> = {
  festival: "#D65A4F",
  music: "#8B5CF6",
  market: "#D9A12B",
  arts: "#2E8BC0",
  outdoors: "#3B8C5A",
  holiday: "#C94A7C",
  school: "#D9702B",
  sports: "#1F9D8B",
  other: "#C2410C",
};

export const EVENT_KEY_LABELS: { type: EventType; label: string }[] = [
  { type: "festival", label: "Festivals" },
  { type: "music", label: "Music" },
  { type: "market", label: "Markets" },
  { type: "arts", label: "Arts" },
  { type: "outdoors", label: "Outdoors" },
  { type: "holiday", label: "Holiday" },
  { type: "school", label: "School" },
  { type: "sports", label: "Sports" },
];

export const LONG_EVENT_DAYS = 7;

export type CommunityEvent = {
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
  date: string;
  end_date?: string;
  time?: string;
  type: EventType;
  subtype?: string;
  confidence?: "confirmed" | "annual-estimated";
  place: string;
};

export function isEventType(value: string): value is EventType {
  return (EVENT_TYPES as readonly string[]).includes(value);
}

export function eventTypeOf(value: string | null | undefined): EventType {
  const normalized = (value ?? "").trim().toLowerCase();
  return isEventType(normalized) ? normalized : "other";
}

export function dayCount(start: string, end?: string | null) {
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${(end || start)}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 1;
  return Math.round((to - from) / 86400000) + 1;
}

export function isLongEvent(event: Pick<CommunityEvent, "date" | "end_date">) {
  return dayCount(event.date, event.end_date) > LONG_EVENT_DAYS;
}

export function eventCoversDay(event: Pick<CommunityEvent, "date" | "end_date">, day: string) {
  const end = event.end_date || event.date;
  return event.date <= day && end >= day;
}

export function eventOverlapsMonth(event: Pick<CommunityEvent, "date" | "end_date">, month: string) {
  const end = event.end_date || event.date;
  return event.date.slice(0, 7) <= month && end.slice(0, 7) >= month;
}

function icsStamp(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsDate(value: string) {
  return value.replace(/-/g, "");
}

function nextDay(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function eventIcs(event: CommunityEvent) {
  const end = event.end_date || event.date;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Historical Earth Archive//Community Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@historical-earth-archive`,
    `DTSTAMP:${icsStamp(new Date().toISOString())}`,
    `DTSTART;VALUE=DATE:${icsDate(event.date)}`,
    `DTEND;VALUE=DATE:${icsDate(nextDay(end))}`,
    `SUMMARY:${event.title.replace(/\n/g, " ")}`,
    event.place ? `LOCATION:${event.place.replace(/\n/g, " ")}` : "",
    event.time ? `DESCRIPTION:${event.time.replace(/\n/g, " ")}` : "",
    event.url ? `URL:${event.url}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadIcs(event: CommunityEvent) {
  const blob = new Blob([eventIcs(event)], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.id}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export function formatAgendaDate(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function formatEventSpan(event: Pick<CommunityEvent, "date" | "end_date" | "time">) {
  const start = formatAgendaDate(event.date);
  const end = event.end_date && event.end_date !== event.date ? formatAgendaDate(event.end_date) : "";
  const range = end ? `${start} – ${end}` : start;
  return event.time ? `${range} · ${event.time}` : range;
}
