const portraitCache = new Map<string, { url: string | null; source: "wikipedia" | "itunes" | null }>();

const USER_AGENT = "HistoricalEarthArchive/1.0 (educational music atlas; portrait lookup)";

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/["“”']/g, "")
    .trim()
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/\s+/g, " ");
}

function namesMatch(left: string, right: string) {
  const a = fold(left);
  const b = fold(right);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json();
}

async function wikipediaPortrait(artist: string) {
  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(artist.replace(/ /g, "_"))}`;
  const summary = await fetchJson(summaryUrl);
  const thumb = summary?.thumbnail?.source || summary?.originalimage?.source;
  if (summary?.type === "standard" && typeof thumb === "string" && namesMatch(summary.title || "", artist)) {
    return thumb as string;
  }
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${artist} musician`)}&srlimit=3&format=json&origin=*`;
  const search = await fetchJson(searchUrl);
  const hit = (search?.query?.search ?? []).find((row: { title?: string }) => namesMatch(row.title || "", artist));
  if (!hit?.title) return null;
  const again = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(hit.title).replace(/ /g, "_"))}`);
  const nextThumb = again?.thumbnail?.source || again?.originalimage?.source;
  if (again?.type === "standard" && typeof nextThumb === "string") return nextThumb as string;
  return null;
}

async function itunesPortrait(artist: string) {
  const data = await fetchJson(`https://itunes.apple.com/search?${new URLSearchParams({ term: artist, entity: "album", limit: "8" })}`);
  const match = (data?.results ?? []).find((row: { artistName?: string; artworkUrl100?: string }) => namesMatch(row.artistName || "", artist) && row.artworkUrl100);
  if (!match?.artworkUrl100) return null;
  return String(match.artworkUrl100).replace(/\/\d+x\d+bb\./, "/300x300bb.");
}

export async function lookupArtistPortrait(artist: string) {
  const key = fold(artist);
  if (!key) return { url: null, source: null };
  const cached = portraitCache.get(key);
  if (cached) return cached;
  try {
    const wiki = await wikipediaPortrait(artist);
    if (wiki) {
      const result = { url: wiki, source: "wikipedia" as const };
      portraitCache.set(key, result);
      return result;
    }
  } catch {
    // Fall through to iTunes artwork.
  }
  try {
    const itunes = await itunesPortrait(artist);
    if (itunes) {
      const result = { url: itunes, source: "itunes" as const };
      portraitCache.set(key, result);
      return result;
    }
  } catch {
    // Use the monogram fallback.
  }
  const empty = { url: null, source: null };
  portraitCache.set(key, empty);
  return empty;
}
