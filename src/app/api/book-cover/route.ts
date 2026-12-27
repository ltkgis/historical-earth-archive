import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const cache = new Map<string, { coverUrl: string | null; openLibraryUrl: string }>();

export async function GET(request: Request) {
  const limited = rateLimit(request, "book-cover", 60, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const title = (params.get("title") ?? "").trim().slice(0, 160);
  const author = (params.get("author") ?? "").trim().slice(0, 120);
  if (!title) return Response.json({ error: "Add a book title." }, { status: 400 });
  const key = `${title}|${author}`.toLowerCase();
  const cached = cache.get(key);
  if (cached) return Response.json(cached);
  const openLibraryUrl = `https://openlibrary.org/search?q=${encodeURIComponent(`${title} ${author}`.trim())}`;
  try {
    const response = await fetch(
      `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}&limit=1`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    const payload = response.ok ? await response.json() : null;
    const coverId = payload?.docs?.[0]?.cover_i;
    const data = {
      coverUrl: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null,
      openLibraryUrl: payload?.docs?.[0]?.key ? `https://openlibrary.org${payload.docs[0].key}` : openLibraryUrl,
    };
    cache.set(key, data);
    return Response.json(data);
  } catch {
    const data = { coverUrl: null, openLibraryUrl };
    return Response.json(data);
  }
}
