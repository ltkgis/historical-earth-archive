import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const cache = new Map<string, string | null>();

export async function GET(request: Request) {
  const limited = rateLimit(request, "movie-trailer", 40, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const title = (params.get("title") ?? "").trim().slice(0, 160);
  const year = (params.get("year") ?? "").trim().slice(0, 4);
  if (!title) return Response.json({ error: "Add a movie title." }, { status: 400 });
  const key = `${title}|${year}`.toLowerCase();
  if (cache.has(key)) return Response.json({ videoId: cache.get(key) });
  try {
    const query = `${title} ${year} official trailer`;
    const response = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (viewing room trailer lookup)", "Accept-Language": "en" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const html = response.ok ? await response.text() : "";
    const videoId = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)?.[1] ?? null;
    cache.set(key, videoId);
    return Response.json({ videoId, query });
  } catch {
    cache.set(key, null);
    return Response.json({ videoId: null });
  }
}
