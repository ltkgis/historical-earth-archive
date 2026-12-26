import { archiveCredit } from "./credit";
import { CATEGORY_LABELS, type MediaItem } from "./types";

export function absoluteUrl(origin: string, value: string | null): string | null {
  if (!value) return null;
  if (value.startsWith("https://") || value.startsWith("http://")) return value;
  if (value.startsWith("/")) return `${origin}${value}`;
  return value;
}

export function streetViewUrl(item: MediaItem): string | null {
  if (item.street_view_url) return item.street_view_url;
  if (item.lat === null || item.lon === null) return null;
  const heading = item.camera_heading_deg;
  const base = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${item.lat},${item.lon}`;
  return heading === null ? base : `${base}&heading=${heading}`;
}

export function flatProperties(item: MediaItem, origin: string) {
  return {
    id: item.id,
    title: item.title,
    capture_year: item.capture_year,
    date_label: item.date_label || item.capture_date,
    date_precision: item.date_precision,
    media_type: item.media_type,
    category: item.category ? CATEGORY_LABELS[item.category] ?? item.category : null,
    category_id: item.category,
    latitude: item.lat,
    longitude: item.lon,
    elevation_m: item.elevation_m,
    bearing_deg: item.camera_heading_deg,
    media_url: absoluteUrl(origin, item.image_url),
    video_url: absoluteUrl(origin, item.video_url),
    matterport_url: item.matterport_url,
    route_coords: item.route_coords,
    excerpt: item.excerpt,
    related_places: item.related_places,
    source_url: item.source_url,
    license: item.license,
    contributor_name: item.contributor_name,
    credit: archiveCredit(item),
    street_view_url: streetViewUrl(item),
    streetview_url: streetViewUrl(item),
    description: item.description,
    evidence_notes: item.evidence_notes || item.provenance,
    capture_date: item.capture_date,
    fov_deg: item.fov_deg,
    confidence: item.confidence,
    verification_status: item.verification_status,
    contributor_handle: item.contributor_handle,
    collection_name: item.collection_name,
    world: item.world || "earth",
    portal_world: item.portal_world,
    culture_kind: item.culture_kind,
    gutenberg_url: item.gutenberg_url,
    youtube_id: item.youtube_id,
  };
}

export function toGisFeature(item: MediaItem, origin: string) {
  return {
    type: "Feature" as const,
    id: item.id,
    geometry:
      item.lat !== null && item.lon !== null
        ? { type: "Point" as const, coordinates: [item.lon, item.lat] }
        : null,
    properties: flatProperties(item, origin),
  };
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function toKml(items: MediaItem[], origin: string): string {
  const placemarks = items
    .filter((item) => item.lat !== null && item.lon !== null)
    .map((item) => {
      const props = flatProperties(item, origin);
      const thumb = props.media_url
        ? `<img src="${xmlEscape(props.media_url)}" width="240" alt="${xmlEscape(item.title)}"/>`
        : "";
      const source = item.source_url
        ? `<p><a href="${xmlEscape(item.source_url)}">Source record</a></p>`
        : "";
      const street = props.streetview_url
        ? `<p><a href="${xmlEscape(props.streetview_url)}">Compare in Street View</a></p>`
        : "";
      const yearLabel = item.date_label || (item.capture_year === null ? "date unknown" : String(item.capture_year));
      const bearing = item.camera_heading_deg === null ? "" : `<p>Bearing ${xmlEscape(String(item.camera_heading_deg))}°</p>`;
      const description = `<![CDATA[${thumb}<p><strong>${xmlEscape(item.title)}</strong></p><p>${xmlEscape(yearLabel)} · ${xmlEscape(item.contributor_name)}</p>${bearing}<p>${xmlEscape(item.description || props.evidence_notes || "")}</p>${source}${street}]]>`;
      const timestamp = item.capture_year === null ? "" : `<TimeStamp><when>${item.capture_year}</when></TimeStamp>`;
      return `    <Placemark>
      <name>${xmlEscape(item.title)}</name>
      ${timestamp}
      <description>${description}</description>
      <Point><coordinates>${item.lon},${item.lat},${item.elevation_m ?? 0}</coordinates></Point>
    </Placemark>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Primary-Source Visual History of Earth</name>
    <description>Approved historical photo and film pins, 1826–present.</description>
${placemarks}
  </Document>
</kml>
`;
}

function csvCell(value: unknown): string {
  const text =
    value === null || value === undefined
      ? ""
      : Array.isArray(value) || typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(items: MediaItem[], origin: string): string {
  const headers = [
    "id",
    "title",
    "capture_year",
    "date_label",
    "date_precision",
    "media_type",
    "category",
    "latitude",
    "longitude",
    "elevation_m",
    "bearing_deg",
    "media_url",
    "video_url",
    "route_coords",
    "excerpt",
    "related_places",
    "source_url",
    "license",
    "contributor_name",
    "credit",
    "street_view_url",
    "description",
    "evidence_notes",
  ];
  const rows = items
    .filter((item) => item.lat !== null && item.lon !== null)
    .map((item) => {
      const props = flatProperties(item, origin);
      return headers.map((key) => csvCell(props[key as keyof typeof props])).join(",");
    });
  return `\uFEFF${headers.join(",")}\n${rows.join("\n")}\n`;
}

export function toGpx(items: MediaItem[]): string {
  const placed = items.filter((item) => item.lat !== null && item.lon !== null);
  const waypoints = placed.map((item) => {
    const year = item.capture_year === null ? "" : `<time>${item.capture_year}</time>`;
    return `  <wpt lat="${item.lat}" lon="${item.lon}"><name>${xmlEscape(item.title)}</name>${year}<desc>${xmlEscape(item.excerpt || item.description || "")}</desc></wpt>`;
  }).join("\n");
  const tracks = items.flatMap((item) => {
    const route = item.route_coords?.length
      ? item.route_coords
      : item.related_places.length > 1
        ? item.related_places.map((place) => [place.lng, place.lat] as [number, number])
        : null;
    if (!route?.length) return [];
    const points = route.map(([lon, lat]) => `      <trkpt lat="${lat}" lon="${lon}"></trkpt>`).join("\n");
    return [`    <trk><name>${xmlEscape(item.title)}</name><trkseg>\n${points}\n    </trkseg></trk>`];
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Historical Earth Archive" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>Historical Earth Archive</name></metadata>
${waypoints}
  <trk>
    <name>Collection tracks</name>
  </trk>
${tracks}
</gpx>
`;
}

export function filterExportItems(
  items: MediaItem[],
  params: URLSearchParams,
): MediaItem[] {
  const collection = params.get("collection");
  const ids = params.get("ids")?.split(",").map((id) => id.trim()).filter(Boolean) ?? [];
  const yearStart = params.has("yearStart") ? Number(params.get("yearStart")) : null;
  const yearEnd = params.has("yearEnd") ? Number(params.get("yearEnd")) : null;
  return items.filter((item) => {
    if (collection && item.collection_name !== collection) return false;
    if (ids.length && !ids.includes(item.id)) return false;
    if (yearStart !== null && Number.isFinite(yearStart) && item.capture_year !== null && item.capture_year < yearStart) return false;
    if (yearEnd !== null && Number.isFinite(yearEnd) && item.capture_year !== null && item.capture_year > yearEnd) return false;
    return true;
  });
}

export function requestOrigin(request: Request): string {
  return new URL(request.url).origin;
}
