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
  | "unesco"
  | "scale-roads";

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
  { id: "us-states", label: "US States", kind: "vector", scope: "us", attribution: "U.S. Census Bureau cartographic boundaries", minZoom: 1 },
  { id: "us-counties", label: "US Counties", kind: "vector", scope: "us", attribution: "U.S. Census Bureau cartographic boundaries", minZoom: 4, needsBbox: true },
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
  { id: "scale-roads", label: "Roads & Highways (Scale-Aware Vector)", kind: "vector", scope: "world", attribution: "U.S. Census TIGERweb, NMDOT, Ohio TIMS, OpenStreetMap" },
];

export const RASTER_LAYER_LABELS = [
  { id: "basemap", label: "Earth basemap imagery", kind: "raster" as const, swatch: "raster", legend: "Imagery tiles under the archive pins · Esri, USGS, or OpenStreetMap" },
  { id: "ortho", label: "Regional orthophotos", kind: "raster" as const, swatch: "raster", legend: "High-resolution aerial tiles for selected regions · public ortho services" },
  { id: "htmc", label: "USGS Historical Topographic Maps", kind: "raster" as const, swatch: "raster-topo", legend: "Historic USGS topo sheets · USGS Historical Topographic Map Collection" },
  { id: "lidar", label: "USGS 3DEP Bare-Earth LiDAR", kind: "raster" as const, swatch: "raster-lidar", legend: "Bare-earth hillshade, slope, or gray relief · USGS National Map 3DEP" },
  { id: "nlcd", label: "NLCD land cover", kind: "raster" as const, swatch: "raster", legend: "Annual land-cover classes · USGS / MRLC National Land Cover Database" },
  { id: "iiif", label: "Allmaps / IIIF historic overlay", kind: "raster" as const, swatch: "raster-topo", legend: "Georeferenced historic map image · Allmaps and the IIIF source" },
];

export const VECTOR_SWATCH: Record<VectorLayerId, string> = {
  "us-states": "polygon",
  "us-counties": "polygon",
  "pad-us": "polygon-green",
  nhd: "line",
  "us-rail": "line-rail",
  nrhp: "point",
  "us-faults": "line-fault",
  "osm-overlays": "polygon",
  "ohm-timeline": "line",
  "natural-earth": "polygon",
  tectonic: "line-plate",
  unesco: "point-unesco",
  "scale-roads": "line",
};

export const VECTOR_LEGEND: Record<VectorLayerId, string> = {
  "us-states": "Light state outlines and labels from zoom 3.5 · U.S. Census Bureau 2023 cartographic boundaries",
  "us-counties": "Light county lines from zoom 4, names from zoom 7 · U.S. Census Bureau 2023 cartographic boundaries",
  "pad-us": "Green protected-area polygons · USGS PAD-US",
  nhd: "Blue river and stream lines · USGS National Hydrography Dataset",
  "us-rail": "Dashed rail lines · Bureau of Transportation Statistics",
  nrhp: "Gold landmark markers · National Park Service National Register",
  "us-faults": "Brown fault traces · USGS Quaternary Fault and Fold Database",
  "osm-overlays": "Water fills and boundary lines · OpenFreeMap © OpenStreetMap",
  "ohm-timeline": "Historic boundary and feature lines · OpenHistoricalMap",
  "natural-earth": "Country outlines, rivers, and places · Natural Earth",
  tectonic: "Dashed plate boundaries and volcano markers · PB2002 and Smithsonian GVP",
  unesco: "Blue heritage markers · UNESCO World Heritage Centre",
  "scale-roads": "Scale-aware roads · Federal, then state, then county, without double-drawing",
};

export function isVectorLayerId(value: string): value is VectorLayerId {
  return VECTOR_LAYERS.some((layer) => layer.id === value);
}
