export type RouteCoord = [number, number];

export function parseRouteCoords(value: unknown): RouteCoord[] | null {
  let raw = value;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (!text) return null;
    try {
      raw = JSON.parse(text);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(raw) || raw.length < 2) return null;
  const coords: RouteCoord[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) return null;
    const lon = Number(entry[0]);
    const lat = Number(entry[1]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return null;
    coords.push([lon, lat]);
  }
  return coords.length >= 2 ? coords : null;
}

function segmentMeters(a: RouteCoord, b: RouteCoord): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function interpolateAlongRoute(coords: RouteCoord[], progress: number): RouteCoord {
  if (coords.length === 0) return [0, 0];
  if (coords.length === 1 || progress <= 0) return coords[0];
  if (progress >= 1) return coords[coords.length - 1];
  const lengths = coords.slice(1).map((point, index) => segmentMeters(coords[index], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (total <= 0) return coords[0];
  let remaining = total * progress;
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index];
    if (remaining <= length || index === lengths.length - 1) {
      const t = length <= 0 ? 0 : remaining / length;
      const start = coords[index];
      const end = coords[index + 1];
      return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
    }
    remaining -= length;
  }
  return coords[coords.length - 1];
}

export function bearingAlongRoute(coords: RouteCoord[], progress: number): number {
  const start = interpolateAlongRoute(coords, Math.max(0, progress - 0.03));
  const end = interpolateAlongRoute(coords, Math.min(1, progress + 0.03));
  const lat1 = (start[1] * Math.PI) / 180;
  const lat2 = (end[1] * Math.PI) / 180;
  const dLon = ((end[0] - start[0]) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function routeBounds(coords: RouteCoord[]): [[number, number], [number, number]] | null {
  if (coords.length === 0) return null;
  const lons = coords.map((point) => point[0]);
  const lats = coords.map((point) => point[1]);
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ];
}
