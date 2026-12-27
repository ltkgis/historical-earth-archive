import { ensureDb } from "@/lib/db";
import { insertPendingItem, saveUpload } from "@/lib/contribute";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type GeoFeature = {
  type?: string;
  geometry?: { type?: string; coordinates?: unknown };
  properties?: Record<string, unknown>;
};

export async function POST(request: Request) {
  const limited = rateLimit(request, "batch", 3, 60_000);
  if (limited) return limited;
  await ensureDb();
  try {
    const form = await request.formData();
    const attested = form.get("rights_attestation");
    const license = form.get("license");
    const contributor = form.get("contributor_name");
    const handle = form.get("contributor_handle");
    const collection = form.get("collection_name");
    const geoFile = form.get("geojson");
    if (!(geoFile instanceof File)) {
      return Response.json({ error: "Attach a GeoJSON FeatureCollection." }, { status: 400 });
    }
    if (geoFile.size > 1_500_000) {
      return Response.json({ error: "GeoJSON must be under 1.5 MB." }, { status: 400 });
    }
    const parsed = JSON.parse(await geoFile.text()) as {
      type?: string;
      schema_version?: string;
      features?: GeoFeature[];
    };
    if (parsed.type !== "FeatureCollection" || !Array.isArray(parsed.features)) {
      return Response.json({ error: "File must be a GeoJSON FeatureCollection." }, { status: 400 });
    }
    if (parsed.schema_version && parsed.schema_version !== "1.0") {
      return Response.json({ error: "Unsupported schema_version. Use 1.0." }, { status: 400 });
    }
    if (parsed.features.length === 0 || parsed.features.length > 40) {
      return Response.json({ error: "Submit between 1 and 40 features." }, { status: 400 });
    }

    const uploads = new Map<string, string>();
    for (const entry of form.getAll("stills")) {
      if (entry instanceof File && entry.size > 0) {
        uploads.set(entry.name, await saveUpload(entry));
      }
    }

    const ids: string[] = [];
    for (const feature of parsed.features) {
      const props = feature.properties ?? {};
      const coords = Array.isArray(feature.geometry?.coordinates) ? feature.geometry?.coordinates : [];
      const filenameRaw = typeof props.image_filename === "string" ? props.image_filename : "";
      const filename = filenameRaw.split("/").pop() || filenameRaw;
      const uploaded = filename ? uploads.get(filename) ?? uploads.get(filenameRaw) ?? null : null;
      const id = await insertPendingItem(
        {
          title: props.title,
          media_type: props.media_type ?? "photo",
          capture_date: props.capture_date ?? props.capture_year,
          capture_date_end: props.capture_date_end,
          date_precision: props.date_precision ?? "year",
          lat: coords[1] ?? props.latitude ?? props.lat,
          lon: coords[0] ?? props.longitude ?? props.lon,
          spatial_accuracy_m: props.spatial_accuracy_m,
          camera_heading_deg: props.bearing_deg ?? props.camera_heading_deg,
          original_format: props.original_format,
          alteration_flag: props.alteration_flag,
          license: props.license ?? license,
          rights_attestation: attested,
          provenance: props.provenance,
          source_url: props.source_url,
          image_url: props.media_url ?? props.image_url,
          video_url: props.video_url,
          embed_url: props.embed_url,
          route_coords: props.route_coords ?? props.route_json,
          excerpt: props.excerpt,
          related_places: props.related_places ?? props.related_places_json,
          subject_tags: props.subject_tags,
          contributor_name: props.contributor_name ?? contributor,
          contributor_handle: props.contributor_handle ?? handle,
          collection_name: props.collection_name ?? collection,
          category: props.category,
          elevation_m: props.elevation_m,
          fov_deg: props.fov_deg,
          confidence: props.confidence,
          evidence_notes: props.evidence_notes,
          world: props.world,
          portal_world: props.portal_world,
        },
        uploaded,
      );
      ids.push(id);
    }
    return Response.json({ ok: true, ids, count: ids.length, moderation_status: "pending" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save batch";
    return Response.json({ error: message }, { status: 400 });
  }
}
