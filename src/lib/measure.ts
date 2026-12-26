export type MeasurePoint = { lat: number; lon: number };

const WGS84_A = 6378137;
const WGS84_F = 1 / 298.257223563;
const WGS84_B = WGS84_A * (1 - WGS84_F);
const AUTHALIC_RADIUS_M = 6371007.181;

function rad(deg: number) {
  return (deg * Math.PI) / 180;
}

function deg(radValue: number) {
  return (radValue * 180) / Math.PI;
}

function haversine(a: MeasurePoint, b: MeasurePoint) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const meters = 2 * AUTHALIC_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const bearing = (deg(Math.atan2(y, x)) + 360) % 360;
  return { meters, bearing };
}

/** WGS84 geodesic inverse. Distance in meters, initial bearing in degrees clockwise from north. */
export function geodesicInverse(a: MeasurePoint, b: MeasurePoint): { meters: number; bearing: number } {
  if (a.lat === b.lat && a.lon === b.lon) return { meters: 0, bearing: 0 };
  const φ1 = rad(a.lat);
  const φ2 = rad(b.lat);
  const L = rad(b.lon - a.lon);
  const U1 = Math.atan((1 - WGS84_F) * Math.tan(φ1));
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(φ2));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  let λ = L;
  let sinσ = 0;
  let cosσ = 0;
  let σ = 0;
  let sinα = 0;
  let cos2α = 0;
  let cos2σm = 0;
  let converged = false;

  for (let i = 0; i < 100; i += 1) {
    const sinλ = Math.sin(λ);
    const cosλ = Math.cos(λ);
    sinσ = Math.hypot(cosU2 * sinλ, cosU1 * sinU2 - sinU1 * cosU2 * cosλ);
    if (sinσ === 0) return { meters: 0, bearing: 0 };
    cosσ = sinU1 * sinU2 + cosU1 * cosU2 * cosλ;
    σ = Math.atan2(sinσ, cosσ);
    sinα = (cosU1 * cosU2 * sinλ) / sinσ;
    cos2α = 1 - sinα * sinα;
    cos2σm = cos2α === 0 ? 0 : cosσ - (2 * sinU1 * sinU2) / cos2α;
    const C = (WGS84_F / 16) * cos2α * (4 + WGS84_F * (4 - 3 * cos2α));
    const λPrev = λ;
    λ = L + (1 - C) * WGS84_F * sinα * (σ + C * sinσ * (cos2σm + C * cosσ * (-1 + 2 * cos2σm * cos2σm)));
    if (Math.abs(λ - λPrev) < 1e-12) {
      converged = true;
      break;
    }
  }

  if (!converged) return haversine(a, b);

  const uSq = (cos2α * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
  const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const Δσ =
    B *
    sinσ *
    (cos2σm +
      (B / 4) *
        (cosσ * (-1 + 2 * cos2σm * cos2σm) -
          (B / 6) * cos2σm * (-3 + 4 * sinσ * sinσ) * (-3 + 4 * cos2σm * cos2σm)));
  const meters = WGS84_B * A * (σ - Δσ);
  const bearing =
    (deg(Math.atan2(cosU2 * Math.sin(λ), cosU1 * sinU2 - sinU1 * cosU2 * Math.cos(λ))) + 360) % 360;
  if (!Number.isFinite(meters) || !Number.isFinite(bearing)) return haversine(a, b);
  return { meters, bearing };
}

export function pathLengthMeters(points: MeasurePoint[], close = false) {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += geodesicInverse(points[i - 1], points[i]).meters;
  if (close && points.length > 2) total += geodesicInverse(points[points.length - 1], points[0]).meters;
  return total;
}

export function lastSegment(points: MeasurePoint[]) {
  if (points.length < 2) return null;
  return geodesicInverse(points[points.length - 2], points[points.length - 1]);
}

/** Spherical polygon area on the WGS84 authalic sphere. */
export function polygonAreaM2(points: MeasurePoint[]) {
  if (points.length < 3) return 0;
  const ring = [...points, points[0]];
  let total = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const lon1 = rad(ring[i].lon);
    const lat1 = rad(ring[i].lat);
    const lon2 = rad(ring[i + 1].lon);
    const lat2 = rad(ring[i + 1].lat);
    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((total * AUTHALIC_RADIUS_M * AUTHALIC_RADIUS_M) / 2);
}

function group(value: number, digits: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function formatDistance(meters: number) {
  const feet = meters * 3.280839895013123;
  const miles = meters / 1609.344;
  const feetDigits = feet < 100 ? 1 : 0;
  const mileDigits = miles < 10 ? 3 : 2;
  const metric =
    meters < 1000
      ? `${group(meters, meters < 100 ? 1 : 0)} m`
      : `${group(meters / 1000, meters < 10000 ? 3 : 2)} km`;
  return {
    imperial: `${group(feet, feetDigits)} ft · ${group(miles, mileDigits)} mi`,
    metric,
  };
}

export function formatArea(squareMeters: number) {
  const acres = squareMeters / 4046.8564224;
  const sqFeet = squareMeters * 10.763910416709722;
  const sqMiles = squareMeters / 2589988.110336;
  const hectares = squareMeters / 10000;
  const sqKm = squareMeters / 1_000_000;
  return {
    acres: `${group(acres, acres < 10 ? 3 : 2)} acres`,
    imperial: `${group(sqFeet, sqFeet < 100 ? 1 : 0)} sq ft · ${group(sqMiles, sqMiles < 1 ? 4 : 3)} sq mi`,
    metric: `${group(hectares, hectares < 10 ? 3 : 2)} ha · ${group(sqKm, sqKm < 1 ? 4 : 3)} km²`,
  };
}

export function formatBearing(bearing: number) {
  return `${bearing.toFixed(1)}°`;
}
