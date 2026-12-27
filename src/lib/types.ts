export const SUBJECT_TAGS = [
  "glacier",
  "coastline",
  "forest",
  "river",
  "urban",
  "geology",
  "monument",
  "agriculture",
] as const;

export const SUBJECT_TAG_COLORS: Record<(typeof SUBJECT_TAGS)[number], string> = {
  glacier: "#2E8BC0",
  coastline: "#1F9D8B",
  forest: "#3B8C5A",
  river: "#1d5f9a",
  urban: "#D97706",
  geology: "#2563EB",
  monument: "#8d4328",
  agriculture: "#0D9488",
};

export const CATEGORY_COLORS: Record<string, string> = {
  forest_ecology: "#3B8C5A",
  glaciers_snowpack: "#2E8BC0",
  coastlines_hydrology: "#1F9D8B",
  urban_architecture: "#D97706",
  home_movies_family: "#C94A7C",
  landmarks_roads: "#8d4328",
  civic_property_land_use: "#6d4aa8",
};

export const MEDIA_KEYWORD_COLORS: Record<string, string> = {
  photo: "#D97706",
  film_clip: "#C94A7C",
  film_still: "#C94A7C",
  story: "#15803D",
  song: "#7C3AED",
  novel: "#15803D",
};

export const MEDIA_TYPES = ["photo", "film_clip", "film_still", "story", "song", "screen", "novel", "supply"] as const;
export const CULTURE_KINDS = ["story", "song", "screen", "novel", "supply"] as const;
export const PLACE_CONFIDENCE = ["high", "medium", "needs-check"] as const;
export const ALTERATION_FLAGS = ["unedited_scan", "restored", "ai_upscaled"] as const;
export const VERIFICATION_STATUSES = [
  "exact_georeferenced",
  "community_verified",
  "candidate",
  "unplaced",
] as const;
export const ORIGINAL_FORMATS = ["8mm", "16mm", "35mm", "glass_plate", "print", "slide"] as const;
export const LICENSES = [
  "public_domain",
  "cc_by_4_owner",
  "external_embed_only",
] as const;
export const DATE_PRECISIONS = ["day", "month", "year", "decade", "circa"] as const;

export const CATEGORIES = [
  { id: "forest_ecology", label: "Forest & Ecology (e.g., Piñon-Juniper)" },
  { id: "glaciers_snowpack", label: "Glaciers & Snowpack" },
  { id: "coastlines_hydrology", label: "Coastlines & Hydrology" },
  { id: "urban_architecture", label: "Urban & Architecture" },
  { id: "home_movies_family", label: "Home Movies & Family Archives" },
  { id: "landmarks_roads", label: "Landmarks & Roads" },
  { id: "civic_property_land_use", label: "Civic, Property & Land Use" },
] as const;

export const CATEGORY_IDS = CATEGORIES.map((item) => item.id);

export type SubjectTag = (typeof SUBJECT_TAGS)[number];
export type MediaType = (typeof MEDIA_TYPES)[number];
export type CultureKind = (typeof CULTURE_KINDS)[number];
export type PlaceConfidence = (typeof PLACE_CONFIDENCE)[number];
export type AlterationFlag = (typeof ALTERATION_FLAGS)[number];
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export type OriginalFormat = (typeof ORIGINAL_FORMATS)[number];
export type License = (typeof LICENSES)[number];
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type RelatedPlace = {
  name: string;
  lat: number;
  lng: number;
  snippet: string;
  confidence?: PlaceConfidence;
  note?: string;
};

export type PlaceCue = {
  at: number;
  end?: number;
  label: string;
  lat: number;
  lng: number;
};

export type SupplyNode = {
  name: string;
  role: string;
  lat: number;
  lng: number;
  illustrative: boolean;
};

export type SupplyChain = {
  assembly: SupplyNode[];
  parts: SupplyNode[];
  note: string;
};

export type MediaItem = {
  id: string;
  collection_id: string | null;
  title: string;
  media_type: MediaType;
  capture_date: string | null;
  capture_date_end: string | null;
  date_precision: string;
  capture_year: number | null;
  date_label: string | null;
  description: string | null;
  street_view_url: string | null;
  lat: number | null;
  lon: number | null;
  spatial_accuracy_m: number | null;
  camera_heading_deg: number | null;
  original_format: string | null;
  alteration_flag: AlterationFlag;
  verification_status: VerificationStatus;
  license: License;
  rights_attestation: boolean;
  provenance: string | null;
  source_url: string | null;
  image_url: string | null;
  video_url: string | null;
  embed_url: string | null;
  route_coords: [number, number][] | null;
  excerpt: string | null;
  related_places: RelatedPlace[];
  subject_tags: string[];
  category: string | null;
  elevation_m: number | null;
  fov_deg: number | null;
  confidence: number | null;
  evidence_notes: string | null;
  contributor_name: string;
  contributor_handle: string | null;
  collection_name: string | null;
  moderation_status: string;
  created_at: string;
  world: string;
  portal_world: string | null;
  culture_kind: string | null;
  youtube_id: string | null;
  youtube_start: number | null;
  spotify_url: string | null;
  gutenberg_url: string | null;
  place_cues: PlaceCue[];
  supply: SupplyChain | null;
  then_image_url: string | null;
  now_image_url: string | null;
  then_label: string | null;
  now_label: string | null;
  matterport_url: string | null;
  portal_lat: number | null;
  portal_lon: number | null;
};

export type Verification = {
  id: string;
  media_item_id: string;
  action: string;
  note: string | null;
  suggested_lat: number | null;
  suggested_lon: number | null;
  suggested_heading_deg: number | null;
  created_at: string;
};

export type ContributorRoll = {
  contributor_name: string;
  contributor_handle: string | null;
  pin_count: number;
  verified_count: number;
  earliest_year: number;
};

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((item) => [item.id, item.label]),
);

export const LICENSE_LABELS: Record<License, string> = {
  public_domain: "Public Domain — pre-1929 / US Gov / expired",
  cc_by_4_owner: "Original Owner / Family Archive — CC BY 4.0",
  external_embed_only: "External Public Link / Embed Only",
};
