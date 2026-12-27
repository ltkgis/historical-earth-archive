const portraitCache = new Map<string, { url: string | null; source: "itunes" | null; credit: string | null }>();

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
  return a === b;
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  return response.json();
}

async function itunesPortrait(artist: string) {
  const data = await fetchJson(`https://itunes.apple.com/search?${new URLSearchParams({ term: artist, entity: "album", limit: "8" })}`);
  const match = (data?.results ?? []).find((row: { artistName?: string; artworkUrl100?: string }) => namesMatch(row.artistName || "", artist) && row.artworkUrl100);
  if (!match?.artworkUrl100) return null;
  return String(match.artworkUrl100).replace(/\/\d+x\d+bb\./, "/300x300bb.");
}

export async function lookupArtistPortrait(artist: string) {
  const key = fold(artist);
  if (!key) return { url: null, source: null, credit: null };
  const cached = portraitCache.get(key);
  if (cached) return cached;
  try {
    const itunes = await itunesPortrait(artist);
    if (itunes) {
      const result = { url: itunes, source: "itunes" as const, credit: "Album artwork from iTunes" };
      portraitCache.set(key, result);
      return result;
    }
  } catch {
    // Use the monogram fallback.
  }
  const empty = { url: null, source: null, credit: null };
  portraitCache.set(key, empty);
  return empty;
}
