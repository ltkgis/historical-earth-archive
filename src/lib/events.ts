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
};

function icsStamp(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function eventIcs(event: CommunityEvent) {
  const end = event.ends_at || event.starts_at;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Historical Earth Archive//Community Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@historical-earth-archive`,
    `DTSTAMP:${icsStamp(new Date().toISOString())}`,
    `DTSTART:${icsStamp(event.starts_at)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${event.title.replace(/\n/g, " ")}`,
    event.venue ? `LOCATION:${event.venue.replace(/\n/g, " ")}` : "",
    event.description ? `DESCRIPTION:${event.description.replace(/\n/g, " ")}` : "",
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
