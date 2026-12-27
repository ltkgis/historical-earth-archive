import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const cache = new Map<string, { at: number; data: unknown }>();
const USER_AGENT = "HistoricalEarthArchive/1.0 (educational reader; Project Gutenberg search)";

async function fetchWithTimeout(url: string, init: RequestInit, ms = 7000) {
  return fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(ms) }).catch(() => null);
}

async function readGutenbergText(id: string, preferred?: string) {
  const urls = [preferred, `https://www.gutenberg.org/files/${id}/${id}-0.txt`, `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`].filter(Boolean) as string[];
  for (const url of urls) {
    const response = await fetchWithTimeout(url, { headers: { Accept: "text/plain", "User-Agent": USER_AGENT } }, 12000);
    if (response?.ok) return (await response.text()).slice(0, 400_000);
  }
  return "";
}

async function searchGutenberg(search: string) {
  const gutendex = await fetchWithTimeout(`https://gutendex.com/books?search=${encodeURIComponent(search)}`, { headers: { Accept: "application/json", "User-Agent": USER_AGENT } }, 4000);
  if (gutendex?.ok) {
    const payload = await gutendex.json();
    return (payload.results ?? []).slice(0, 12).map((book: { id: number; title: string; authors?: { name: string }[] }) => ({
      id: book.id,
      title: book.title,
      authors: (book.authors ?? []).map((author) => author.name),
    }));
  }
  const page = await fetchWithTimeout(`https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(search)}`, { headers: { Accept: "text/html", "User-Agent": USER_AGENT } }, 10000);
  if (!page?.ok) return null;
  const html = await page.text();
  const results: { id: number; title: string; authors: string[] }[] = [];
  const pattern = /href="\/ebooks\/(\d+)"[^>]*>[\s\S]*?<span class="title">([^<]+)<\/span>[\s\S]*?<span class="subtitle">([^<]*)<\/span>/g;
  for (const match of html.matchAll(pattern)) {
    results.push({ id: Number(match[1]), title: match[2].trim(), authors: match[3].trim() ? [match[3].trim()] : [] });
    if (results.length >= 12) break;
  }
  return results;
}

export async function GET(request: Request) {
  const limited = rateLimit(request, "gutenberg-search", 30, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const search = (params.get("search") ?? "").trim().slice(0, 120);
  const id = (params.get("id") ?? "").trim();
  const cacheKey = id ? `id:${id}` : `search:${search.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < 1000 * 60 * 30) return Response.json(cached.data);
  try {
    if (id) {
      if (!/^\d+$/.test(id)) return Response.json({ error: "Unknown Gutenberg book." }, { status: 400 });
      const text = await readGutenbergText(id);
      if (!text) return Response.json({ error: "Gutenberg book not found." }, { status: 404 });
      const data = { book: { id: Number(id), title: `Gutenberg ${id}` }, text };
      cache.set(cacheKey, { at: Date.now(), data });
      return Response.json(data);
    }
    if (search.length < 2) return Response.json({ results: [] });
    const results = await searchGutenberg(search);
    if (results === null) return Response.json({ error: "Gutenberg search is unavailable.", results: [] }, { status: 502 });
    const data = { results };
    cache.set(cacheKey, { at: Date.now(), data });
    return Response.json(data);
  } catch {
    return Response.json({ error: "Gutenberg search is unavailable." }, { status: 502 });
  }
}
