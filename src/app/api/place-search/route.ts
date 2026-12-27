import { geocodeName } from "@/lib/geoparse";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "place-search", 30, 60_000);
  if (limited) return limited;
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 160);
  if (query.length < 2) return Response.json({ error: "Add a place name." }, { status: 400 });
  try {
    const census = await fetch(
      `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(query)}&benchmark=Public_AR_Current&format=json`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    ).catch(() => null);
    if (census?.ok) {
      const payload = await census.json();
      const match = payload?.result?.addressMatches?.[0];
      if (match?.coordinates) {
        return Response.json({
          label: match.matchedAddress || query,
          lat: Number(match.coordinates.y),
          lon: Number(match.coordinates.x),
        });
      }
    }
    const meteo = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    ).catch(() => null);
    if (meteo?.ok) {
      const payload = await meteo.json();
      const hit = payload?.results?.[0];
      if (hit && Number.isFinite(hit.latitude) && Number.isFinite(hit.longitude)) {
        const label = [hit.name, hit.admin1, hit.country].filter(Boolean).join(", ");
        return Response.json({ label, lat: Number(hit.latitude), lon: Number(hit.longitude) });
      }
    }
    const fallback = await geocodeName(query);
    if (fallback) return Response.json({ label: fallback.label, lat: fallback.lat, lon: fallback.lng });
    return Response.json({ error: "No place matched that search." }, { status: 404 });
  } catch {
    return Response.json({ error: "Place search is unavailable." }, { status: 502 });
  }
}
