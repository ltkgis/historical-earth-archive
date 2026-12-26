import { isMadeYouYear, loadMadeYouYear } from "@/lib/songs-that-made-you";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "songs-year-proxy", 30, 60_000);
  if (limited) return limited;
  const year = Number(new URL(request.url).searchParams.get("year"));
  if (!isMadeYouYear(year)) {
    return Response.json({ error: "Choose a birth year from 1928 through 1996." }, { status: 400 });
  }
  const data = await loadMadeYouYear(year);
  return Response.json(data, {
    headers: { "Cache-Control": data.fallback ? "no-store" : "public, max-age=3600" },
  });
}
