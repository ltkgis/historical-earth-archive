export type SongNotesSection = {
  pageTitle: string;
  url: string;
  paragraphs: string[];
};

export type SongNotes = {
  title: string;
  artist: string;
  year: number | null;
  song: SongNotesSection | null;
  artistBio: SongNotesSection | null;
};

const cache = new Map<string, { at: number; data: SongNotes }>();
const UA = "HistoricalEarthArchive/1.0 (song liner notes; https://historical-earth-archive.apps.grok.bot)";

async function wiki(params: Record<string, string>) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  return response.json();
}

async function searchPages(query: string) {
  const data = await wiki({ action: "query", list: "search", srsearch: query, srlimit: "6", srprop: "snippet" });
  const rows = data?.query?.search;
  return Array.isArray(rows) ? rows as { title: string; snippet?: string }[] : [];
}

function plain(value: string) {
  return value.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function tokens(value: string) {
  return fold(value).split(" ").filter((word) => word.length > 2 && !["the", "and", "song", "mix"].includes(word));
}

function overlap(pageTitle: string, name: string) {
  const wanted = tokens(name);
  if (!wanted.length) return false;
  const hay = fold(pageTitle);
  const hits = wanted.filter((word) => hay.includes(word)).length;
  return hits >= Math.min(2, wanted.length) || hay.includes(fold(name));
}

function looksLikeSong(pageTitle: string, snippet: string, title: string, artist: string) {
  if (/disambiguation/i.test(pageTitle) || /^(list of|billboard)\b/i.test(pageTitle)) return false;
  if (!overlap(pageTitle, title) && !overlap(`${pageTitle} ${plain(snippet)}`, title)) return false;
  const hay = fold(`${pageTitle} ${plain(snippet)}`);
  return hay.includes("song") || hay.includes("single") || overlap(pageTitle, artist) || overlap(pageTitle, title);
}

function looksLikeArtist(pageTitle: string, snippet: string, artist: string) {
  if (/disambiguation/i.test(pageTitle) || /^(list of|billboard)\b/i.test(pageTitle)) return false;
  if (!overlap(pageTitle, artist)) return false;
  const hay = fold(`${pageTitle} ${plain(snippet)}`);
  return /\b(singer|band|musician|songwriter|rapper|composer|group|duo|orchestra|bandleader)\b/.test(hay) || overlap(pageTitle, artist);
}

async function extractPage(pageTitle: string, paragraphCount: number): Promise<SongNotesSection | null> {
  const data = await wiki({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    titles: pageTitle,
    redirects: "1",
  });
  const pages = data?.query?.pages;
  const page = pages ? Object.values(pages)[0] as { title?: string; extract?: string; missing?: boolean } : null;
  if (!page?.extract || page.missing) return null;
  const cleaned = page.extract.replace(/\n{2,}/g, "\n").trim().slice(0, 2200);
  let paragraphs = cleaned
    .split(/\n+/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter((part) => part.length > 70 && !/^==/.test(part));
  if (paragraphs.length < 2) {
    const sentences = cleaned.replace(/\s+/g, " ").split(/(?<=\.)\s+/).filter((part) => part.length > 40);
    paragraphs = [];
    let current = "";
    for (const sentence of sentences) {
      current = current ? `${current} ${sentence}` : sentence;
      if (current.length > 280) {
        paragraphs.push(current);
        current = "";
      }
      if (paragraphs.length >= paragraphCount) break;
    }
    if (current && paragraphs.length < paragraphCount) paragraphs.push(current);
  }
  paragraphs = paragraphs.slice(0, paragraphCount);
  if (!paragraphs.length) return null;
  const title = page.title || pageTitle;
  return {
    pageTitle: title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
    paragraphs,
  };
}

async function findSong(title: string, artist: string, year: number | null) {
  const queries = [
    `"${title}" "${artist}" song`,
    `"${title}" (song)`,
    year ? `"${title}" ${year} song` : `"${title}" song`,
  ];
  for (const query of queries) {
    const hits = await searchPages(query);
    const match = hits.find((hit) => looksLikeSong(hit.title, plain(hit.snippet ?? ""), title, artist));
    if (!match) continue;
    const section = await extractPage(match.title, 4);
    if (section) return section;
  }
  return null;
}

async function findArtist(artist: string) {
  if (!artist) return null;
  const hits = await searchPages(`"${artist}"`);
  const match = hits.find((hit) => looksLikeArtist(hit.title, hit.snippet ?? "", artist))
    ?? hits.find((hit) => overlap(hit.title, artist) && !/disambiguation/i.test(hit.title));
  if (!match) return null;
  return extractPage(match.title, 3);
}

export async function loadSongNotes(title: string, artist: string, year: number | null): Promise<SongNotes> {
  const key = `${title}|${artist}|${year ?? ""}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 12 * 60 * 60_000) return hit.data;
  let song = await findSong(title, artist, year);
  let artistBio = await findArtist(artist);
  if (!artistBio && artist) artistBio = await extractPage(artist, 3);
  const data = { title, artist, year, song, artistBio };
  if (song && artistBio) cache.set(key, { at: Date.now(), data });
  return data;
}
