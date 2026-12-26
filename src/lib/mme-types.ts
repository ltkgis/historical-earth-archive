export type MmeReviewGate = "public_safe" | "client_utility" | "private_personal_gpw" | "private_cultural_restricted";

export type MmeMap = {
  map_id: string;
  title: string;
  date_taken: string | null;
  date_created: string | null;
  source_images: number | null;
  tile_bucket: string;
  tms: true;
  bounds: [[number, number], [number, number]] | null;
  bbox_wsen: [number, number, number, number] | null;
  center: [number, number] | null;
  default_zoom: number | null;
  min_zoom: number | null;
  max_zoom: number | null;
  review_gate: MmeReviewGate;
  has_dem: boolean;
  dem_bucket: string | null;
  dem_min_elev: number | null;
  dem_max_elev: number | null;
  dem_elev_units: string | null;
  dem_min_zoom: number | null;
  dem_max_zoom: number | null;
  dem_max_native_zoom: number | null;
  dem_colormap: string[];
  dem_colormap_stops: number[];
};
