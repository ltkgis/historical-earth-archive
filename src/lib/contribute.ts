import { randomUUID } from "node:crypto";
import { sql } from "./db";
import {
  cleanText,
  isAllowedPublicUrl,
  oneOf,
  optionalNumber,
  parseTags,
  requireOneOf,
  sniffImage,
  toEmbedUrl,
  yearFromDate,
  enums,
} from "./validate";
import { parseRouteCoords } from "./route";

const MAX_UPLOAD = 2 * 1024 * 1024;

export type ContributeInput = {
  title: unknown;
  media_type: unknown;
  capture_date: unknown;
  capture_date_end?: unknown;
  date_precision: unknown;
  lat: unknown;
  lon: unknown;
  spatial_accuracy_m?: unknown;
  camera_heading_deg?: unknown;
  original_format?: unknown;
  alteration_flag?: unknown;
  license: unknown;
  rights_attestation: unknown;
  provenance?: unknown;
  source_url?: unknown;
  image_url?: unknown;
  video_url?: unknown;
  embed_url?: unknown;
  route_coords?: unknown;
  route_json?: unknown;
  subject_tags?: unknown;
  contributor_name: unknown;
  contributor_handle?: unknown;
  collection_name?: unknown;
  category?: unknown;
  elevation_m?: unknown;
  fov_deg?: unknown;
  confidence?: unknown;
  evidence_notes?: unknown;
};

export async function saveUpload(file: File): Promise<string> {
  if (file.size <= 0 || file.size > MAX_UPLOAD) {
    throw new Error("Each image must be between 1 byte and 2 MB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImage(bytes);
  if (!contentType) throw new Error("Uploads must be JPEG, PNG, or WebP images.");
  const id = randomUUID();
  await sql("insert into media_uploads (id, content_type, bytes) values ($1, $2, $3)", [
    id,
    contentType,
    Buffer.from(bytes),
  ]);
  return `/api/uploads/${id}`;
}

export async function insertPendingItem(
  input: ContributeInput,
  imageUrl: string | null,
): Promise<string> {
  const title = cleanText(input.title, 180);
  const contributor = cleanText(input.contributor_name, 120);
  const captureDate = cleanText(input.capture_date, 32);
  const license = requireOneOf(input.license, enums.LICENSES);
  const attested = input.rights_attestation === true || input.rights_attestation === "true" || input.rights_attestation === "on";
  if (!title) throw new Error("Title is required.");
  if (!contributor) throw new Error("A public contributor credit name is required.");
  if (!license) throw new Error("Choose a valid license.");
  if (!attested) throw new Error("The legal rights affirmation is required.");
  const year = yearFromDate(captureDate);
  if (!year) throw new Error("Enter a capture year between 1826 and the present.");

  const lat = optionalNumber(input.lat, -90, 90);
  const lon = optionalNumber(input.lon, -180, 180);
  const heading = optionalNumber(input.camera_heading_deg, 0, 359);
  const accuracy = optionalNumber(input.spatial_accuracy_m, 1, 100000);
  const mediaType = oneOf(input.media_type, enums.MEDIA_TYPES, "photo");
  const alteration = oneOf(input.alteration_flag, enums.ALTERATION_FLAGS, "unedited_scan");
  const format = input.original_format
    ? requireOneOf(input.original_format, enums.ORIGINAL_FORMATS)
    : null;
  const precision = oneOf(input.date_precision, enums.DATE_PRECISIONS, "year");
  const sourceUrl = cleanText(input.source_url, 500);
  const remoteImage = cleanText(input.image_url, 500);
  const remoteVideo = cleanText(input.video_url, 500);
  const embedRaw = cleanText(input.embed_url, 500);
  const routeCoords = parseRouteCoords(input.route_coords ?? input.route_json);
  if ((input.route_coords || input.route_json) && !routeCoords) {
    throw new Error("Route coordinates must be a JSON array of [longitude, latitude] pairs.");
  }
  const handle = cleanText(input.contributor_handle, 200);
  const collection = cleanText(input.collection_name, 160);
  const provenance = cleanText(input.provenance, 1200);
  const evidence = cleanText(input.evidence_notes, 1200);
  const endDate = cleanText(input.capture_date_end, 32);
  const category = input.category ? requireOneOf(input.category, enums.CATEGORY_IDS) : null;
  if (input.category && !category) throw new Error("Choose a valid category.");
  const elevation = optionalNumber(input.elevation_m, -500, 9000);
  const fov = optionalNumber(input.fov_deg, 1, 180);
  const confidence = optionalNumber(input.confidence, 0, 1);

  if (sourceUrl && !isAllowedPublicUrl(sourceUrl)) {
    throw new Error("Source links must be https URLs from a public archive, Wikimedia, YouTube, or a U.S. government site.");
  }
  if (remoteImage && !isAllowedPublicUrl(remoteImage) && !remoteImage.startsWith("/api/uploads/")) {
    throw new Error("Image links must be https URLs from a public archive or Wikimedia.");
  }
  if (remoteVideo && !isAllowedPublicUrl(remoteVideo)) {
    throw new Error("Video links must be https URLs from a public archive, Wikimedia, YouTube, or a U.S. government site.");
  }
  const embed = embedRaw ? toEmbedUrl(embedRaw) : null;
  if (embedRaw && !embed) {
    throw new Error("Film embeds must be public Internet Archive or YouTube https links.");
  }
  if (handle) {
    if (handle.startsWith("@")) {
      if (!/^@[A-Za-z0-9_]{1,30}$/.test(handle)) {
        throw new Error("Contributor @handles may use letters, numbers, and underscores.");
      }
    } else if (handle.startsWith("https://")) {
      try {
        new URL(handle);
      } catch {
        throw new Error("Contributor links must be valid https URLs.");
      }
    } else {
      throw new Error("Contributor handle must be an https link or an @handle.");
    }
  }

  const finalImage = imageUrl || remoteImage || null;
  if (!finalImage && !embed && !remoteVideo) {
    throw new Error("Upload a still image or provide a public Internet Archive, Wikimedia, YouTube, or video link.");
  }

  const id = randomUUID();
  const verification = lat === null || lon === null ? "unplaced" : "candidate";
  let collectionId: string | null = null;
  if (collection) {
    collectionId = `col-${collection.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;
    await sql(
      `insert into collections (id, name, description) values ($1, $2, $3) on conflict (id) do nothing`,
      [collectionId, collection, "Contributor collection"],
    );
  }

  await sql(
    `insert into media_items (
      id, collection_id, title, media_type, capture_date, capture_date_end, date_precision, capture_year,
      lat, lon, spatial_accuracy_m, camera_heading_deg, original_format, alteration_flag, verification_status,
      license, rights_attestation, provenance, source_url, image_url, video_url, embed_url, route_json, subject_tags,
      contributor_name, contributor_handle, collection_name, moderation_status,
      category, elevation_m, fov_deg, confidence, evidence_notes
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,$15,
      $16,$17,$18,$19,$20,$21,$22,$23::jsonb,$24::jsonb,
      $25,$26,$27,'pending',
      $28,$29,$30,$31,$32
    )`,
    [
      id,
      collectionId,
      title,
      mediaType,
      captureDate,
      endDate || null,
      precision,
      year,
      lat,
      lon,
      accuracy,
      heading,
      format,
      alteration,
      verification,
      license,
      true,
      provenance || null,
      sourceUrl || null,
      finalImage,
      remoteVideo || null,
      embed,
      routeCoords ? JSON.stringify(routeCoords) : null,
      JSON.stringify(parseTags(input.subject_tags)),
      contributor,
      handle || null,
      collection || null,
      category,
      elevation,
      fov,
      confidence,
      evidence || provenance || null,
    ],
  );
  await sql(
    `insert into moderation_queue (id, media_item_id, kind, status, reason)
     values ($1, $2, 'submission', 'pending', $3)`,
    [randomUUID(), id, "Public contribution awaiting review"],
  );
  return id;
}
