import { loadMmeMaps, mmePublicMode } from "@/lib/mme-orthomosaics";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "mme-maps", 40, 60_000);
  if (limited) return limited;
  const catalog = await loadMmeMaps();
  return Response.json({
    source: catalog.source,
    publicMode: mmePublicMode(),
    privateIncluded: catalog.privateIncluded,
    count: catalog.maps.length,
    maps: catalog.maps,
  });
}
