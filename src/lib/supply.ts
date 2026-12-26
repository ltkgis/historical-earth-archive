import type { SupplyChain, SupplyNode } from "./types";

export function greatCircle(from: [number, number], to: [number, number], steps = 48): [number, number][] {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lon1 = toRad(from[0]);
  const lat1 = toRad(from[1]);
  const lon2 = toRad(to[0]);
  const lat2 = toRad(to[1]);
  const delta = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2,
  ));
  if (!Number.isFinite(delta) || delta < 1e-6) return [from, to];
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const a = Math.sin((1 - f) * delta) / Math.sin(delta);
    const b = Math.sin(f * delta) / Math.sin(delta);
    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
    points.push([toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))]);
  }
  return points;
}

export function supplyArcs(chain: SupplyChain | null): GeoJSON.FeatureCollection {
  if (!chain) return { type: "FeatureCollection", features: [] };
  const hubs = chain.assembly.length ? chain.assembly : chain.parts.slice(0, 1);
  const features: GeoJSON.Feature[] = [];
  for (const part of chain.parts) {
    for (const hub of hubs) {
      features.push({
        type: "Feature",
        properties: { name: `${part.name} → ${hub.name}`, illustrative: part.illustrative || hub.illustrative },
        geometry: { type: "LineString", coordinates: greatCircle([part.lng, part.lat], [hub.lng, hub.lat]) },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

export function supplyPins(chain: SupplyChain | null): SupplyNode[] {
  if (!chain) return [];
  return [...chain.parts, ...chain.assembly];
}
