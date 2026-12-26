import { isVectorLayerId, type VectorLayerId } from "@/lib/vector-layers";

export const dynamic = "force-dynamic";

type FeatureCollection = { type: "FeatureCollection"; features: GeoJSON.Feature[] };

const cache = globalThis as unknown as { vectorCache?: Map<string, { at: number; body: FeatureCollection }> };

function store() {
  cache.vectorCache ??= new Map();
  return cache.vectorCache;
}

function bboxParam(url: URL) {
  const raw = url.searchParams.get("bbox");
  if (!raw) return null;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((value) => !Number.isFinite(value))) return null;
  const [west, south, east, north] = parts;
  if (east <= west || north <= south) return null;
  return { west, south, east, north };
}

function offsetFor(bbox: { west: number; south: number; east: number; north: number } | null) {
  if (!bbox) return 0.02;
  return Math.max(0.0008, Math.max(bbox.east - bbox.west, bbox.north - bbox.south) / 180);
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "historical-earth-archive/1.0", Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Source returned ${response.status}`);
  return response.json() as Promise<unknown>;
}

function asCollection(value: unknown): FeatureCollection {
  if (!value || typeof value !== "object") return { type: "FeatureCollection", features: [] };
  const record = value as { type?: string; features?: GeoJSON.Feature[]; error?: unknown };
  if (record.error) throw new Error("Source query failed");
  return { type: "FeatureCollection", features: Array.isArray(record.features) ? record.features : [] };
}

function arcgisUrl(base: string, fields: string, bbox: ReturnType<typeof bboxParam>, where: string, offset: number) {
  const params = new URLSearchParams({
    where,
    outFields: fields,
    returnGeometry: "true",
    outSR: "4326",
    f: "geojson",
    resultRecordCount: "350",
    maxAllowableOffset: String(offset),
  });
  if (bbox) {
    params.set("geometry", `${bbox.west},${bbox.south},${bbox.east},${bbox.north}`);
    params.set("geometryType", "esriGeometryEnvelope");
    params.set("inSR", "4326");
    params.set("spatialRel", "esriSpatialRelIntersects");
  }
  return `${base}?${params.toString()}`;
}

function tag(collection: FeatureCollection, layer: VectorLayerId, nameKeys: string[]) {
  return {
    type: "FeatureCollection" as const,
    features: collection.features.map((feature, index) => {
      const props = (feature.properties ?? {}) as Record<string, unknown>;
      const name = nameKeys.map((key) => props[key]).find((value) => typeof value === "string" && value.trim()) ?? layer;
      return {
        ...feature,
        properties: { ...props, _layer: layer, _name: String(name), _fid: String(props.GEOID ?? props.OBJECTID ?? props.id ?? index) },
      };
    }),
  };
}

async function loadLayer(id: VectorLayerId, bbox: ReturnType<typeof bboxParam>): Promise<FeatureCollection> {
  const offset = offsetFor(bbox);
  if (id === "us-states") {
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/0/query",
      "NAME,STUSAB,GEOID",
      bbox,
      "1=1",
      bbox ? offset : 0.04,
    )));
    return tag(data, id, ["NAME"]);
  }
  if (id === "us-counties") {
    if (!bbox) throw new Error("Zoom in to load counties");
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/State_County/MapServer/1/query",
      "NAME,GEOID,STATE",
      bbox,
      "1=1",
      offset,
    )));
    return tag(data, id, ["NAME"]);
  }
  if (id === "pad-us") {
    if (!bbox) throw new Error("Zoom in to load protected areas");
    const where = "Des_Tp IN ('NP','NF','WA','NM') OR Mang_Name IN ('BLM','USFS','NPS')";
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://services.arcgis.com/v01gqwM5QqNysAAi/arcgis/rest/services/Manager_Name_PADUS/FeatureServer/0/query",
      "Unit_Nm,Des_Tp,Mang_Name,State_Nm",
      bbox,
      where,
      offset,
    )));
    return tag(data, id, ["Unit_Nm"]);
  }
  if (id === "nhd") {
    if (!bbox) throw new Error("Zoom in to load hydrography");
    const flow = asCollection(await fetchJson(arcgisUrl(
      "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/4/query",
      "GNIS_NAME,FCODE",
      bbox,
      "1=1",
      offset,
    )));
    const water = asCollection(await fetchJson(arcgisUrl(
      "https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/10/query",
      "GNIS_NAME,FCODE",
      bbox,
      "1=1",
      offset,
    )));
    return tag({ type: "FeatureCollection", features: [...flow.features, ...water.features] }, id, ["GNIS_NAME"]);
  }
  if (id === "us-rail") {
    if (!bbox) throw new Error("Zoom in to load railroads");
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_North_American_Rail_Network_Lines/FeatureServer/0/query",
      "RROWNER1,STATEAB,SUBDIV",
      bbox,
      "COUNTRY='US' OR COUNTRY IS NULL",
      offset,
    )));
    return tag(data, id, ["RROWNER1", "SUBDIV"]);
  }
  if (id === "nrhp") {
    if (!bbox) throw new Error("Zoom in to load National Register districts");
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://services3.arcgis.com/OYP7N6mAJJCyH6hd/arcgis/rest/services/NationalRegisterofHistoricPlaces_Polygon/FeatureServer/0/query",
      "RESNAME,RESTRICT_,BND_TYPE",
      bbox,
      "RESTRICT_='Unrestricted'",
      offset,
    )));
    return tag(data, id, ["RESNAME"]);
  }
  if (id === "us-faults") {
    if (!bbox) throw new Error("Zoom in to load faults");
    const data = asCollection(await fetchJson(arcgisUrl(
      "https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/quaternary_faults_with_buffers/FeatureServer/0/query",
      "name,age,fault_id",
      bbox,
      "1=1",
      offset,
    )));
    return tag(data, id, ["name"]);
  }
  if (id === "natural-earth") {
    const [countries, rivers, places] = await Promise.all([
      fetchJson("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"),
      fetchJson("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_rivers_lake_centerlines.geojson"),
      fetchJson("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_populated_places_simple.geojson"),
    ]);
    return tag({
      type: "FeatureCollection",
      features: [...asCollection(countries).features, ...asCollection(rivers).features, ...asCollection(places).features],
    }, id, ["NAME", "name", "ADMIN"]);
  }
  if (id === "tectonic") {
    const [plates, volcanoes] = await Promise.all([
      fetchJson("https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/PB2002_boundaries.json"),
      fetchJson("https://webservices.volcano.si.edu/geoserver/GVP-VOTW/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=GVP-VOTW:Smithsonian_VOTW_Holocene_Volcanoes&outputFormat=application/json"),
    ]);
    return tag({
      type: "FeatureCollection",
      features: [...asCollection(plates).features, ...asCollection(volcanoes).features],
    }, id, ["Name", "Volcano_Name", "name"]);
  }
  if (id === "unesco") {
    const features: GeoJSON.Feature[] = [];
    for (let offsetRows = 0; offsetRows < 1400; offsetRows += 100) {
      const page = await fetchJson(`https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?limit=100&offset=${offsetRows}`) as {
        results?: { name_en?: string; states_names?: string[]; coordinates?: { geometry?: { coordinates?: number[][] } }; geo_point_2d?: { lon?: number; lat?: number } }[];
      };
      const rows = page.results ?? [];
      for (const row of rows) {
        const point = row.coordinates?.geometry?.coordinates?.[0];
        const lon = point?.[0] ?? row.geo_point_2d?.lon;
        const lat = point?.[1] ?? row.geo_point_2d?.lat;
        if (typeof lon !== "number" || typeof lat !== "number") continue;
        features.push({
          type: "Feature",
          properties: { name: row.name_en ?? "World Heritage Site", states: (row.states_names ?? []).join(", ") },
          geometry: { type: "Point", coordinates: [lon, lat] },
        });
      }
      if (rows.length < 100) break;
    }
    return tag({ type: "FeatureCollection", features }, id, ["name"]);
  }
  return { type: "FeatureCollection", features: [] };
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isVectorLayerId(id) || id === "osm-overlays" || id === "ohm-timeline") {
    return Response.json({ error: "Unknown vector layer" }, { status: 404 });
  }
  const url = new URL(request.url);
  const bbox = bboxParam(url);
  const key = `${id}:${bbox ? `${bbox.west.toFixed(2)},${bbox.south.toFixed(2)},${bbox.east.toFixed(2)},${bbox.north.toFixed(2)}` : "all"}`;
  const hit = store().get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000) return Response.json(hit.body);
  try {
    const body = await loadLayer(id, bbox);
    store().set(key, { at: Date.now(), body });
    return Response.json(body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vector layer unavailable";
    return Response.json({ type: "FeatureCollection", features: [], error: message }, { status: 502 });
  }
}
