import { sql } from "./db";
import { parseRelatedPlaces } from "./places";
import { parseRouteCoords } from "./route";
import type { MediaItem, Verification } from "./types";

function asTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function mapItem(row: Record<string, unknown>): MediaItem {
  return {
    id: String(row.id),
    collection_id: row.collection_id ? String(row.collection_id) : null,
    title: String(row.title),
    media_type: row.media_type as MediaItem["media_type"],
    capture_date: row.capture_date ? String(row.capture_date) : null,
    capture_date_end: row.capture_date_end ? String(row.capture_date_end) : null,
    date_precision: String(row.date_precision ?? "year"),
    capture_year: row.capture_year === null || row.capture_year === undefined ? null : Number(row.capture_year),
    date_label: row.date_label ? String(row.date_label) : null,
    description: row.description ? String(row.description) : null,
    street_view_url: row.street_view_url ? String(row.street_view_url) : null,
    lat: row.lat === null || row.lat === undefined ? null : Number(row.lat),
    lon: row.lon === null || row.lon === undefined ? null : Number(row.lon),
    spatial_accuracy_m:
      row.spatial_accuracy_m === null || row.spatial_accuracy_m === undefined
        ? null
        : Number(row.spatial_accuracy_m),
    camera_heading_deg:
      row.camera_heading_deg === null || row.camera_heading_deg === undefined
        ? null
        : Number(row.camera_heading_deg),
    original_format: row.original_format ? String(row.original_format) : null,
    alteration_flag: row.alteration_flag as MediaItem["alteration_flag"],
    verification_status: row.verification_status as MediaItem["verification_status"],
    license: row.license as MediaItem["license"],
    rights_attestation: Boolean(row.rights_attestation),
    provenance: row.provenance ? String(row.provenance) : null,
    source_url: row.source_url ? String(row.source_url) : null,
    image_url: row.image_url ? String(row.image_url) : null,
    video_url: row.video_url ? String(row.video_url) : null,
    embed_url: row.embed_url ? String(row.embed_url) : null,
    route_coords: parseRouteCoords(row.route_json ?? row.route_coords),
    excerpt: row.excerpt ? String(row.excerpt) : null,
    related_places: parseRelatedPlaces(row.related_places_json ?? row.related_places),
    subject_tags: asTags(row.subject_tags),
    category: row.category ? String(row.category) : null,
    elevation_m: row.elevation_m === null || row.elevation_m === undefined ? null : Number(row.elevation_m),
    fov_deg: row.fov_deg === null || row.fov_deg === undefined ? null : Number(row.fov_deg),
    confidence: row.confidence === null || row.confidence === undefined ? null : Number(row.confidence),
    evidence_notes: row.evidence_notes ? String(row.evidence_notes) : null,
    contributor_name: String(row.contributor_name),
    contributor_handle: row.contributor_handle ? String(row.contributor_handle) : null,
    collection_name: row.collection_name ? String(row.collection_name) : null,
    moderation_status: String(row.moderation_status),
    created_at: String(row.created_at),
    world: row.world ? String(row.world) : "earth",
    portal_world: row.portal_world ? String(row.portal_world) : null,
  };
}

export async function listApprovedItems(): Promise<MediaItem[]> {
  const rows = await sql<Record<string, unknown>>(
    `select * from media_items where moderation_status = 'approved' order by capture_year asc nulls last, title asc`,
  );
  return rows.map(mapItem);
}

export async function getItem(id: string): Promise<MediaItem | null> {
  const rows = await sql<Record<string, unknown>>("select * from media_items where id = $1", [id]);
  return rows[0] ? mapItem(rows[0]) : null;
}

export async function listVerifications(id: string): Promise<Verification[]> {
  const rows = await sql<Record<string, unknown>>(
    "select * from verifications where media_item_id = $1 order by created_at desc",
    [id],
  );
  return rows.map((row) => ({
    id: String(row.id),
    media_item_id: String(row.media_item_id),
    action: String(row.action),
    note: row.note ? String(row.note) : null,
    suggested_lat: row.suggested_lat === null || row.suggested_lat === undefined ? null : Number(row.suggested_lat),
    suggested_lon: row.suggested_lon === null || row.suggested_lon === undefined ? null : Number(row.suggested_lon),
    suggested_heading_deg:
      row.suggested_heading_deg === null || row.suggested_heading_deg === undefined
        ? null
        : Number(row.suggested_heading_deg),
    created_at: String(row.created_at),
  }));
}

export function toFeature(item: MediaItem) {
  return {
    type: "Feature" as const,
    id: item.id,
    geometry:
      item.lat !== null && item.lon !== null
        ? { type: "Point" as const, coordinates: [item.lon, item.lat] }
        : null,
    properties: {
      id: item.id,
      title: item.title,
      media_type: item.media_type,
      capture_date: item.capture_date,
      capture_date_end: item.capture_date_end,
      date_precision: item.date_precision,
      capture_year: item.capture_year,
      date_label: item.date_label,
      description: item.description,
      street_view_url: item.street_view_url,
      spatial_accuracy_m: item.spatial_accuracy_m,
      camera_heading_deg: item.camera_heading_deg,
      original_format: item.original_format,
      alteration_flag: item.alteration_flag,
      verification_status: item.verification_status,
      license: item.license,
      provenance: item.provenance,
      source_url: item.source_url,
      image_url: item.image_url,
      video_url: item.video_url,
      embed_url: item.embed_url,
      route_coords: item.route_coords,
      excerpt: item.excerpt,
      related_places: item.related_places,
      subject_tags: item.subject_tags,
      contributor_name: item.contributor_name,
      contributor_handle: item.contributor_handle,
      collection_name: item.collection_name,
      world: item.world || "earth",
      portal_world: item.portal_world,
    },
  };
}
