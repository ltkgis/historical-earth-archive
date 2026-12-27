export type SongContext = {
  title: string;
  artist: string;
  songSummary: string;
  artistSummary: string;
  hometown: string;
  hometownKind: "birthplace" | "hometown" | "";
  hometownLat: number | null;
  hometownLng: number | null;
  places: { name: string; lat: number; lng: number }[];
  credit: string;
};

const cache = new Map<string, { at: number; data: SongContext }>();
const UA = "HistoricalEarthArchive/1.0 (song liner notes; https://historical-earth-archive.apps.grok.bot)";

async function getJson(url: string) {
  const response = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) return null;
  return response.json();
}

async function wikiSummary(title: string) {
  const data = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
  if (!data || data.type === "disambiguation") return "";
  return String(data.extract ?? "").slice(0, 900);
}

async function geocode(name: string) {
  if (!name) return null;
  const data = await getJson(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(name)}`);
  const row = Array.isArray(data) ? data[0] : null;
  const lat = Number(row?.lat);
  const lng = Number(row?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export async function loadSongContext(title: string, artist: string): Promise<SongContext> {
  const key = `${title}|${artist}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 12 * 60 * 60_000) return hit.data;
  const songSummary = (await wikiSummary(`${title} (${artist} song)`)) || (await wikiSummary(title));
  const artistSummary = await wikiSummary(artist);
  let hometown = "";
  let hometownKind: SongContext["hometownKind"] = "";
  try {
    const search = await getJson(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(`artist:"${artist}"`)}&fmt=json&limit=1`);
    const id = search?.artists?.[0]?.id;
    if (id) {
      const detail = await getJson(`https://musicbrainz.org/ws/2/artist/${id}?inc=area-rels&fmt=json`);
      const birthplace = detail?.["begin-area"]?.name || "";
      hometown = birthplace || detail?.area?.name || "";
      hometownKind = birthplace ? "birthplace" : hometown ? "hometown" : "";
      if (hometown && detail?.area?.name && detail.area.name !== hometown) hometown = `${hometown}, ${detail.area.name}`;
    }
  } catch {
    hometown = "";
    hometownKind = "";
  }
  const point = hometown ? await geocode(hometown) : null;
  const placeNames = [...`${title} ${songSummary}`.matchAll(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\b/g)]
    .map((match) => match[1])
    .filter((name) => name.length > 3 && !/^(The|This|That|With|From|Song|Album)$/.test(name))
    .slice(0, 3);
  const places = [];
  for (const name of placeNames) {
    const found = await geocode(name);
    if (found) places.push({ name, ...found });
  }
  const data: SongContext = {
    title,
    artist,
    songSummary: songSummary || "No public song history was found for this title.",
    artistSummary: artistSummary || "No public artist biography was found.",
    hometown,
    hometownKind,
    hometownLat: point?.lat ?? null,
    hometownLng: point?.lng ?? null,
    places,
    credit: "Grokipedia, MusicBrainz, and OpenStreetMap",
  };
  if (hometown) cache.set(key, { at: Date.now(), data });
  return data;
}
