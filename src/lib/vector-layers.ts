export type LayerKind = "raster" | "vector";
export type LayerScope = "us" | "world" | "earth";

export type VectorLayerId =
  | "us-states"
  | "us-counties"
  | "pad-us"
  | "nhd"
  | "us-rail"
  | "nrhp"
  | "us-faults"
  | "osm-overlays"
  | "ohm-timeline"
  | "natural-earth"
  | "tectonic"
  | "unesco";

export type VectorLayerDef = {
  id: VectorLayerId;
  label: string;
  kind: "vector";
  scope: LayerScope;
  attribution: string;
  minZoom?: number;
  needsBbox?: boolean;
};

export const VECTOR_LAYERS: VectorLayerDef[] = [
  { id: "us-states", label: "US States", kind: "vector", scope: "us", attribution: "U.S. Census Bureau TIGERweb" },
  { id: "us-counties", label: "US Counties", kind: "vector", scope: "us", attribution: "U.S. Census Bureau TIGERweb", minZoom: 5, needsBbox: true },
  { id: "pad-us", label: "USGS Protected Areas (PAD-US)", kind: "vector", scope: "us", attribution: "USGS PAD-US", minZoom: 4, needsBbox: true },
  { id: "nhd", label: "USGS National Hydrography", kind: "vector", scope: "us", attribution: "USGS National Hydrography Dataset", minZoom: 5, needsBbox: true },
  { id: "us-rail", label: "BTS US Railroads", kind: "vector", scope: "us", attribution: "Bureau of Transportation Statistics, North American Rail Network", minZoom: 5, needsBbox: true },
  { id: "nrhp", label: "NPS National Register Districts & Landmarks", kind: "vector", scope: "us", attribution: "National Park Service, public non-restricted National Register listings", minZoom: 6, needsBbox: true },
  { id: "us-faults", label: "USGS Quaternary Faults", kind: "vector", scope: "us", attribution: "USGS Quaternary Fault and Fold Database", minZoom: 4, needsBbox: true },
  { id: "osm-overlays", label: "OpenFreeMap / OSM overlays", kind: "vector", scope: "world", attribution: "OpenFreeMap © OpenStreetMap contributors" },
  { id: "ohm-timeline", label: "OpenHistoricalMap vector timeline", kind: "vector", scope: "world", attribution: "OpenHistoricalMap" },
  { id: "natural-earth", label: "Natural Earth boundaries, rivers, places", kind: "vector", scope: "world", attribution: "Natural Earth" },
  { id: "tectonic", label: "Tectonic plates & active volcanoes", kind: "vector", scope: "world", attribution: "PB2002 plate boundaries; Smithsonian Global Volcanism Program" },
  { id: "unesco", label: "UNESCO World Heritage Sites", kind: "vector", scope: "world", attribution: "UNESCO World Heritage Centre" },
];

export const RASTER_LAYER_LABELS = [
  { id: "basemap", label: "Earth basemap imagery", kind: "raster" as const },
  { id: "ortho", label: "Regional orthophotos", kind: "raster" as const },
  { id: "htmc", label: "USGS Historical Topographic Maps", kind: "raster" as const },
  { id: "lidar", label: "USGS 3DEP Bare-Earth LiDAR", kind: "raster" as const },
  { id: "nlcd", label: "NLCD land cover", kind: "raster" as const },
  { id: "iiif", label: "Allmaps / IIIF historic overlay", kind: "raster" as const },
];

export function isVectorLayerId(value: string): value is VectorLayerId {
  return VECTOR_LAYERS.some((layer) => layer.id === value);
}
