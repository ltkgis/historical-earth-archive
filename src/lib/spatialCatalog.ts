export type RoadLevel = "federal" | "state" | "county" | "global";

export type SpatialLayerEntry = {
  id: string;
  name: string;
  level: RoadLevel;
  source: string;
  bbox: [number, number, number, number];
  minZoom: number;
  maxZoom: number;
  url: string;
  type: "arcgis";
  layer: number;
  nameField: string;
};

export const SPATIAL_CATALOG: SpatialLayerEntry[] = [
  {
    id: "tiger-primary",
    name: "Federal Interstates & US Highways",
    level: "federal",
    source: "U.S. Census Bureau TIGERweb Transportation",
    bbox: [-125, 24, -66, 50],
    minZoom: 0,
    maxZoom: 8,
    url: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer",
    type: "arcgis",
    layer: 0,
    nameField: "NAME",
  },
  {
    id: "nmdot-roads",
    name: "New Mexico NMDOT Roads",
    level: "state",
    source: "NMDOT State Owned Roads",
    bbox: [-109.1, 31.3, -103, 37.1],
    minZoom: 8,
    maxZoom: 11,
    url: "https://services7.arcgis.com/fdxAYNZ9OCyQZXdN/arcgis/rest/services/NMDOT_State_Owned_Roads/FeatureServer",
    type: "arcgis",
    layer: 3,
    nameField: "ROUTEID",
  },
  {
    id: "odot-roads",
    name: "Ohio ODOT Roads",
    level: "state",
    source: "Ohio TIMS Road Inventory",
    bbox: [-84.9, 38.3, -80.5, 42.0],
    minZoom: 8,
    maxZoom: 11,
    url: "https://tims.dot.state.oh.us/ags/rest/services/Roadway_Information/Road_Inventory/FeatureServer",
    type: "arcgis",
    layer: 0,
    nameField: "ROUTE_ID",
  },
  {
    id: "tiger-secondary",
    name: "Census TIGER secondary roads",
    level: "federal",
    source: "U.S. Census Bureau TIGERweb Transportation",
    bbox: [-125, 24, -66, 50],
    minZoom: 8,
    maxZoom: 11,
    url: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer",
    type: "arcgis",
    layer: 5,
    nameField: "NAME",
  },
  {
    id: "otero-roads",
    name: "Otero County, NM roads",
    level: "county",
    source: "U.S. Census TIGER local roads clipped to Otero County",
    bbox: [-106.3, 31.8, -105.2, 33.4],
    minZoom: 11,
    maxZoom: 20,
    url: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer",
    type: "arcgis",
    layer: 8,
    nameField: "NAME",
  },
  {
    id: "mahoning-roads",
    name: "Mahoning County, OH roads",
    level: "county",
    source: "U.S. Census TIGER local roads clipped to Mahoning County",
    bbox: [-80.9, 40.9, -80.5, 41.2],
    minZoom: 11,
    maxZoom: 20,
    url: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer",
    type: "arcgis",
    layer: 8,
    nameField: "NAME",
  },
  {
    id: "tiger-local",
    name: "Local roads fallback",
    level: "global",
    source: "U.S. Census TIGER local roads, with OpenStreetMap as the worldwide fallback",
    bbox: [-180, -85, 180, 85],
    minZoom: 11,
    maxZoom: 20,
    url: "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer",
    type: "arcgis",
    layer: 8,
    nameField: "NAME",
  },
];

export function bboxIntersects(a: [number, number, number, number], b: [number, number, number, number]) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

export function roadsForView(zoom: number, view: [number, number, number, number]) {
  const covering = SPATIAL_CATALOG.filter((entry) => bboxIntersects(entry.bbox, view));
  const tier: RoadLevel = zoom < 8 ? "federal" : zoom < 11 ? "state" : "county";
  let active = covering.filter((entry) => zoom >= entry.minZoom && zoom < entry.maxZoom && (tier === "federal" ? entry.level === "federal" && entry.id === "tiger-primary" : entry.level === tier));
  if (tier === "state" && !active.some((entry) => entry.level === "state")) {
    active = covering.filter((entry) => entry.id === "tiger-secondary");
  }
  if (tier === "county" && !active.some((entry) => entry.level === "county")) {
    active = covering.filter((entry) => entry.id === "tiger-local");
  }
  if (!active.length) active = covering.filter((entry) => entry.id === "tiger-local" || entry.id === "tiger-primary").slice(0, 1);
  return { tier, covering, active };
}
