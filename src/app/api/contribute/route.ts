import { ensureDb } from "@/lib/db";
import { insertPendingItem, saveUpload, saveVideoUpload } from "@/lib/contribute";
import { getItem } from "@/lib/items";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, "contribute", 6, 60_000);
  if (limited) return limited;
  await ensureDb();
  try {
    const form = await request.formData();
    const file = form.get("image");
    let imageUrl: string | null = null;
    if (file instanceof File && file.size > 0) {
      imageUrl = await saveUpload(file);
    }
    const videoFile = form.get("video");
    let uploadedVideo: string | null = null;
    if (videoFile instanceof File && videoFile.size > 0) {
      uploadedVideo = await saveVideoUpload(videoFile);
    }
    const id = await insertPendingItem(
      {
        title: form.get("title"),
        media_type: form.get("media_type"),
        capture_date: form.get("capture_date"),
        capture_date_end: form.get("capture_date_end"),
        date_precision: form.get("date_precision"),
        lat: form.get("lat"),
        lon: form.get("lon"),
        spatial_accuracy_m: form.get("spatial_accuracy_m"),
        camera_heading_deg: form.get("camera_heading_deg"),
        original_format: form.get("original_format"),
        alteration_flag: form.get("alteration_flag"),
        license: form.get("license"),
        rights_attestation: form.get("rights_attestation"),
        provenance: form.get("provenance"),
        source_url: form.get("source_url"),
        image_url: form.get("image_url"),
        video_url: uploadedVideo ?? form.get("video_url"),
        excerpt: form.get("excerpt"),
        related_places: form.get("related_places"),
        embed_url: form.get("embed_url"),
        route_coords: form.get("route_coords"),
        route_json: form.get("route_json"),
        subject_tags: form.getAll("subject_tags"),
        contributor_name: form.get("contributor_name"),
        contributor_handle: form.get("contributor_handle"),
        collection_name: form.get("collection_name"),
        category: form.get("category"),
        elevation_m: form.get("elevation_m"),
        fov_deg: form.get("fov_deg"),
        confidence: form.get("confidence"),
        evidence_notes: form.get("evidence_notes"),
        world: form.get("world"),
        portal_world: form.get("portal_world"),
        culture_kind: form.get("culture_kind"),
        youtube_id: form.get("youtube_id"),
        gutenberg_url: form.get("gutenberg_url"),
        supply_json: form.get("supply_json"),
        matterport_url: form.get("matterport_url"),
      },
      imageUrl,
    );
    const item = await getItem(id);
    return Response.json({ ok: true, id, moderation_status: "pending", item });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save contribution";
    return Response.json({ error: message }, { status: 400 });
  }
}
