import { scanLocations } from "@/lib/geoparse";
import { loadSubstackArticle } from "@/lib/substack";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, "substack-places", 4, 60_000);
  if (limited) return limited;
  try {
    const body = (await request.json()) as { url?: string; text?: string };
    const text = body.text?.trim() || (body.url ? (await loadSubstackArticle(body.url)).text : "");
    if (text.length < 20) throw new Error("Fetch the Substack article before finding locations.");
    const places = await scanLocations(text.slice(0, 12000));
    return Response.json({ places });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not find locations";
    return Response.json({ error: message }, { status: 400 });
  }
}
