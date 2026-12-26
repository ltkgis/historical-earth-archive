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
import { parseRelatedPlaces } from "./places";
import { parseMatterport } from "./matterport";
import { parseRouteCoords } from "./route";
import { WORLDS } from "./worlds";

const MAX_UPLOAD = 2 * 1024 * 1024;

function youtubeIdSafe(value: unknown): boolean {
  return typeof value === "string" && /^[A-Za-z0-9_-]{6,20}$/.test(value.trim());
}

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
  excerpt?: unknown;
  related_places?: unknown;
  related_places_json?: unknown;
  world?: unknown;
  portal_world?: unknown;
  subject_tags?: unknown;
  contributor_name: unknown;
  contributor_handle?: unknown;
  collection_name?: unknown;
  category?: unknown;
  elevation_m?: unknown;
  fov_deg?: unknown;
  confidence?: unknown;
  evidence_notes?: unknown;
  culture_kind?: unknown;
  youtube_id?: unknown;
  gutenberg_url?: unknown;
  supply_json?: unknown;
  matterport_url?: unknown;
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

export async function saveVideoUpload(file: File): Promise<string> {
  if (file.size <= 0 || file.size > 12 * 1024 * 1024) {
    throw new Error("Each video must be between 1 byte and 12 MB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isMp4 = bytes.length > 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  if (!isMp4) throw new Error("Video uploads must be MP4 files.");
  const id = randomUUID();
  await sql("insert into media_uploads (id, content_type, bytes) values ($1, $2, $3)", [
    id,
    "video/mp4",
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

  const relatedPlaces = parseRelatedPlaces(input.related_places ?? input.related_places_json);
  const excerpt = cleanText(input.excerpt, 1200);
  const world = typeof input.world === "string" && input.world.trim() ? input.world.trim() : "earth";
  const allowedWorlds = WORLDS as readonly string[];
  if (!allowedWorlds.includes(world)) throw new Error("Choose a valid world.");
  let lat = optionalNumber(input.lat, -90, 90);
  let lon = optionalNumber(input.lon, world === "sky" ? -180 : -180, world === "sky" ? 360 : 180);
  if (world === "sky" && lon !== null && lon > 180) lon -= 360;
  if ((lat === null || lon === null) && relatedPlaces[0]) {
    lat = relatedPlaces[0].lat;
    lon = relatedPlaces[0].lng;
  }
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

  const cultureSource = mediaType === "story" || mediaType === "song" || mediaType === "screen" || mediaType === "novel" || mediaType === "supply";
  if (sourceUrl && !cultureSource && !isAllowedPublicUrl(sourceUrl)) {
    throw new Error("Source links must be https URLs from a public archive, Wikimedia, YouTube, or a U.S. government site.");
  }
  if (sourceUrl && cultureSource) {
    try {
      const parsed = new URL(sourceUrl);
      if (parsed.protocol !== "https:") throw new Error("bad");
    } catch {
      throw new Error("Story source links must be public https URLs.");
    }
  }
  if (remoteImage && !isAllowedPublicUrl(remoteImage) && !remoteImage.startsWith("/api/uploads/")) {
    throw new Error("Image links must be https URLs from a public archive or Wikimedia.");
  }
  if (remoteVideo && !isAllowedPublicUrl(remoteVideo) && !remoteVideo.startsWith("/api/uploads/")) {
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
  const cultureMedia = mediaType === "story" || mediaType === "song" || mediaType === "screen" || mediaType === "novel" || mediaType === "supply";
  if (!finalImage && !embed && !remoteVideo && !(cultureMedia && (sourceUrl || excerpt || youtubeIdSafe(input.youtube_id)))) {
    throw new Error("Upload a still image or provide a public Internet Archive, Wikimedia, YouTube, video link, or story text.");
  }

  const cultureKind = typeof input.culture_kind === "string" && ["story", "song", "screen", "novel", "supply"].includes(input.culture_kind)
    ? input.culture_kind
    : cultureMedia
      ? mediaType
      : null;
  const youtubeRaw = cleanText(input.youtube_id, 20);
  const youtubeId = youtubeRaw && /^[A-Za-z0-9_-]{6,20}$/.test(youtubeRaw) ? youtubeRaw : null;
  const gutenbergRaw = cleanText(input.gutenberg_url, 300);
  const gutenbergUrl = gutenbergRaw.startsWith("https://www.gutenberg.org/") ? gutenbergRaw : null;
  let supplyJson: string | null = null;
  if (typeof input.supply_json === "string" && input.supply_json.trim()) {
    const parsed = JSON.parse(input.supply_json) as unknown;
    if (!parsed || typeof parsed !== "object") throw new Error("Where Things Are Made needs a supply JSON object.");
    supplyJson = JSON.stringify(parsed);
  }
  if (mediaType === "supply" && !supplyJson) {
    throw new Error("Where Things Are Made items need supplier and assembly nodes.");
  }
  const matterportRaw = cleanText(input.matterport_url, 300);
  const matterportUrl = matterportRaw ? parseMatterport(matterportRaw) : null;
  if (matterportRaw && !matterportUrl) {
    throw new Error("Matterport tours must be a my.matterport.com show link or a bare space id.");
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
      category, elevation_m, fov_deg, confidence, evidence_notes, excerpt, related_places_json,
      world, portal_world, culture_kind, youtube_id, gutenberg_url, supply_json, matterport_url
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,$15,
      $16,$17,$18,$19,$20,$21,$22,$23::jsonb,$24::jsonb,
      $25,$26,$27,'pending',
      $28,$29,$30,$31,$32,$33,$34::jsonb,
      $35,$36,$37,$38,$39,$40::jsonb,$41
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
      excerpt || null,
      relatedPlaces.length ? JSON.stringify(relatedPlaces) : null,
      world,
      typeof input.portal_world === "string" && allowedWorlds.includes(input.portal_world) ? input.portal_world : null,
      cultureKind,
      youtubeId,
      gutenbergUrl,
      supplyJson,
      matterportUrl,
    ],
  );
  await sql(
    `insert into moderation_queue (id, media_item_id, kind, status, reason)
     values ($1, $2, 'submission', 'pending', $3)`,
    [randomUUID(), id, "Public contribution awaiting review"],
  );
  return id;
}
