export const HTMC_ERAS = [
  { id: "1900", label: "As of 1900", year: 1900 },
  { id: "1920", label: "As of 1920", year: 1920 },
  { id: "1940", label: "As of 1940", year: 1940 },
  { id: "1960", label: "As of 1960", year: 1960 },
  { id: "1980", label: "As of 1980", year: 1980 },
  { id: "2006", label: "As of 2006", year: 2006 },
] as const;

export const STARTER_SANBORN =
  "https://data.mapsnap.org/runs/v2.0/iiif/chronoscope/sanborn06116_046.main.iiif.json";

export function htmcTileUrl(year: number): string {
  const rule = encodeURIComponent(JSON.stringify({
    mosaicMethod: "esriMosaicAttribute",
    where: `DateCurrent <= ${year}`,
    sortField: "DateCurrent",
    sortValue: String(year),
    ascending: false,
  }));
  return `https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer/exportImage?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image&mosaicRule=${rule}`;
}

export const OHM_STYLE = "https://www.openhistoricalmap.org/map-styles/main/main.json";

export const LIDAR_FUNCTIONS = [
  { id: "Hillshade Multidirectional", label: "Multi-Directional Hillshade" },
  { id: "Hillshade Gray", label: "Hillshade Gray" },
  { id: "Slope Map", label: "Slope Map" },
] as const;

export type LidarFunction = (typeof LIDAR_FUNCTIONS)[number]["id"];

export function lidarTileUrl(rendering: LidarFunction): string {
  return `/api/lidar?fn=${encodeURIComponent(rendering)}&bbox={bbox-epsg-3857}`;
}
