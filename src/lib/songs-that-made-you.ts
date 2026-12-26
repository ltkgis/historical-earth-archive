export type MadeYouSong = {
  id: string;
  year: number;
  rank: number;
  title: string;
  artist: string;
  note: string;
  youtubeUrl: string;
  videoId: string | null;
};

export type MadeYouStoryBlock = {
  heading: string;
  text: string;
};

export type MadeYouYear = {
  birthYear: number;
  theme: string;
  themeSong: string;
  credit: string;
  source: string;
  fallback: boolean;
  story: MadeYouStoryBlock[];
  songs: MadeYouSong[];
};

const YEAR_MIN = 1928;
const YEAR_MAX = 1996;
const YEAR_HOST = "www.summitinnnm.com";
const yearCache = new Map<number, { at: number; data: MadeYouYear }>();
const topTenHtmlCache = new Map<string, { at: number; html: string }>();
const videoCache = new Map<string, string | null>();

export function isMadeYouYear(year: number) {
  return Number.isInteger(year) && year >= YEAR_MIN && year <= YEAR_MAX;
}

export function yearPageUrl(year: number) {
  if (!isMadeYouYear(year)) throw new Error("Year out of range");
  return `https://${YEAR_HOST}/songs-that-made-you/born-in-${year}.html`;
}

export function topTenPageUrl(year: number) {
  if (!isMadeYouYear(year)) throw new Error("Year out of range");
  if (year >= 1965 && year <= 1980) return `https://${YEAR_HOST}/songs-that-made-you/top-10s-born-in-${year}.html`;
  if (year <= 1945) return `https://${YEAR_HOST}/songs-that-made-you/silent-generation-top-10s.html`;
  if (year <= 1964) return `https://${YEAR_HOST}/songs-that-made-you/baby-boomers-top-10s.html`;
  return `https://${YEAR_HOST}/songs-that-made-you/millennials-top-10s.html`;
}

function allowedPath(year: number, kind: "year" | "top10") {
  if (kind === "year") return `/songs-that-made-you/born-in-${year}.html`;
  if (year >= 1965 && year <= 1980) return `/songs-that-made-you/top-10s-born-in-${year}.html`;
  if (year <= 1945) return "/songs-that-made-you/silent-generation-top-10s.html";
  if (year <= 1964) return "/songs-that-made-you/baby-boomers-top-10s.html";
  return "/songs-that-made-you/millennials-top-10s.html";
}

function isAllowedYearUrl(year: number, href: string, kind: "year" | "top10" = "year") {
  try {
    const url = new URL(href);
    return url.protocol === "https:"
      && url.hostname === YEAR_HOST
      && url.pathname === allowedPath(year, kind)
      && url.search === ""
      && url.hash === "";
  } catch {
    return false;
  }
}

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(value: string) {
  return decode(value.replace(/<[^>]+>/g, " "));
}

function youtubeHref(attrs: string) {
  const href = decode(attrs.match(/\bhref="([^"]+)"/i)?.[1] ?? "");
  if (!href) return "";
  try {
    const url = new URL(href, "https://www.youtube.com");
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.hostname !== "www.youtube.com" && url.hostname !== "youtube.com" && url.hostname !== "youtu.be") return "";
    url.protocol = "https:";
    return url.toString();
  } catch {
    return "";
  }
}

function videoIdFromUrl(href: string) {
  try {
    const url = new URL(href);
    const watch = url.searchParams.get("v");
    if (watch && /^[A-Za-z0-9_-]{11}$/.test(watch)) return watch;
    const short = url.hostname === "youtu.be" ? url.pathname.split("/").filter(Boolean)[0] : "";
    return short && /^[A-Za-z0-9_-]{11}$/.test(short) ? short : null;
  } catch {
    return null;
  }
}

function fallbackYear(year: number): MadeYouYear {
  return {
    birthYear: year,
    theme: `Songs from the years after ${year}`,
    themeSong: "",
    credit: "Songs That Made You",
    source: yearPageUrl(year),
    fallback: true,
    story: [],
    songs: [
      { id: `${year}-fallback-1`, year, rank: 1, title: "What a Wonderful World", artist: "Louis Armstrong", note: "Live year page unavailable. This sample keeps the Listening Room open.", youtubeUrl: "https://www.youtube.com/results?search_query=What+a+Wonderful+World+Louis+Armstrong", videoId: null },
      { id: `${year}-fallback-2`, year, rank: 2, title: "Stand by Me", artist: "Ben E. King", note: "Sample track while the year page is unreachable.", youtubeUrl: "https://www.youtube.com/results?search_query=Stand+by+Me+Ben+E.+King", videoId: null },
    ],
  };
}

function readingAfter(html: string, from: number) {
  const slice = html.slice(from, from + 1200);
  const match = slice.match(/^\s*<h3>([\s\S]*?)<\/h3>/i);
  if (!match) return "";
  const text = stripTags(match[1]);
  if (!text || /what your songs say/i.test(text) || /see the full top 10/i.test(text)) return "";
  return text;
}

function songFromParts(birthYear: number, year: number, rank: number, title: string, artist: string, href: string, note: string, offset: number): MadeYouSong | null {
  if (!title || !artist) return null;
  return {
    id: `${birthYear}-${year}-${rank}-${offset}`,
    year,
    rank,
    title,
    artist,
    note,
    youtubeUrl: href || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`,
    videoId: href ? videoIdFromUrl(href) : null,
  };
}

export function parseTopTenHtml(html: string, birthYear: number): MadeYouSong[] {
  const songs: MadeYouSong[] = [];
  if (birthYear >= 1965 && birthYear <= 1980) {
    const yearPattern = /<h3><strong>(\d{4})<\/strong><\/h3>\s*<ol>([\s\S]*?)<\/ol>/gi;
    let yearMatch: RegExpExecArray | null;
    while ((yearMatch = yearPattern.exec(html))) {
      const year = Number(yearMatch[1]);
      const itemPattern = /<h4>\s*<a\b([^>]*)>([\s\S]*?)<\/a>\s*by\s*([\s\S]*?)<\/h4>/gi;
      let item: RegExpExecArray | null;
      let rank = 0;
      while ((item = itemPattern.exec(yearMatch[2]))) {
        rank += 1;
        const song = songFromParts(birthYear, year, rank, stripTags(item[2]), stripTags(item[3]), youtubeHref(item[1]), "", songs.length);
        if (song) songs.push(song);
      }
    }
    return songs;
  }

  const start = html.search(new RegExp(`<h2>\\s*Born in ${birthYear}:\\s*The Top 10s\\s*</h2>`, "i"));
  if (start < 0) return songs;
  const rest = html.slice(start);
  const next = rest.slice(4).search(/<h2>\s*Born in \d{4}:/i);
  const section = next >= 0 ? rest.slice(0, next + 4) : rest;
  const blockPattern = /<p><strong>(\d{4})<\/strong><br>([\s\S]*?)<\/p>/gi;
  let block: RegExpExecArray | null;
  while ((block = blockPattern.exec(section))) {
    const year = Number(block[1]);
    const itemPattern = /<a\b([^>]*)>([\s\S]*?)<\/a>\s*by\s*([^<]+)/gi;
    let item: RegExpExecArray | null;
    let rank = 0;
    while ((item = itemPattern.exec(block[2]))) {
      rank += 1;
      const song = songFromParts(birthYear, year, rank, stripTags(item[2]), stripTags(item[3]), youtubeHref(item[1]), "", songs.length);
      if (song) songs.push(song);
    }
  }
  return songs;
}

function songsFromHtml(html: string, birthYear: number, note: string, offset: number): MadeYouSong[] {
  const songs: MadeYouSong[] = [];
  const songPattern = /<h4>\s*(\d{4})\s*[—–-]\s*#(\d+)\s*:\s*<a\b([^>]*)>([\s\S]*?)<\/a>\s*[—–-]\s*([\s\S]*?)<\/h4>/gi;
  let match: RegExpExecArray | null;
  while ((match = songPattern.exec(html))) {
    const href = youtubeHref(match[3]);
    const title = stripTags(match[4]);
    const artist = stripTags(match[5]);
    if (!title || !artist) continue;
    songs.push({
      id: `${birthYear}-${match[1]}-${match[2]}-${offset + songs.length}`,
      year: Number(match[1]),
      rank: Number(match[2]),
      title,
      artist,
      note,
      youtubeUrl: href || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`,
      videoId: href ? videoIdFromUrl(href) : null,
    });
  }
  return songs;
}

export function parseMadeYouHtml(html: string, birthYear: number): MadeYouYear {
  const theme = stripTags(html.match(/<h3><strong>\d{4}:[\s\S]*?<\/strong><\/h3>/i)?.[0] ?? "") || `Born in ${birthYear}`;
  const themeSong = stripTags(html.match(/<h3><strong>\s*Your theme song:\s*<\/strong>[\s\S]*?<\/h3>/i)?.[0] ?? "");
  const story: MadeYouStoryBlock[] = [];
  if (theme) story.push({ heading: `Born in ${birthYear}`, text: theme });
  if (themeSong) story.push({ heading: "Theme song", text: themeSong });

  const songs: MadeYouSong[] = [];
  const sectionPattern = /<h2>(Your [\s\S]*?)<\/h2>([\s\S]*?)(?=<h2>|$)/gi;
  let section: RegExpExecArray | null;
  while ((section = sectionPattern.exec(html))) {
    const heading = stripTags(section[1]);
    const body = section[2];
    const overview = [...body.matchAll(/<h3>([\s\S]*?)<\/h3>/gi)]
      .map((entry) => stripTags(entry[1]))
      .find((text) => text && !/what your songs say/i.test(text) && !/see the full top 10/i.test(text) && !/<ol/i.test(text));
    if (overview) story.push({ heading, text: overview });

    const listPattern = /<ol>([\s\S]*?)<\/ol>/gi;
    let list: RegExpExecArray | null;
    while ((list = listPattern.exec(body))) {
      const note = readingAfter(body, list.index + list[0].length) || overview || "";
      if (note) {
        const yearLabel = stripTags(list[1].match(/<h4>\s*(\d{4})/)?.[1] ?? "");
        story.push({ heading: yearLabel ? `${yearLabel} songs` : heading, text: note });
      }
      for (const song of songsFromHtml(list[1], birthYear, note, songs.length)) songs.push(song);
    }
  }

  if (songs.length === 0) {
    for (const song of songsFromHtml(html, birthYear, "", 0)) songs.push(song);
  }

  return {
    birthYear,
    theme,
    themeSong,
    credit: "Songs That Made You",
    source: yearPageUrl(birthYear),
    fallback: songs.length === 0,
    story,
    songs: songs.length ? songs : fallbackYear(birthYear).songs,
  };
}

async function resolveVideoId(song: MadeYouSong) {
  if (song.videoId) return song.videoId;
  const key = `${song.title}|${song.artist}`;
  if (videoCache.has(key)) return videoCache.get(key) ?? null;
  try {
    const parsed = URL.canParse(song.youtubeUrl) ? new URL(song.youtubeUrl) : null;
    const url = parsed && parsed.protocol === "https:" && (parsed.hostname === "www.youtube.com" || parsed.hostname === "youtube.com")
      ? parsed.toString()
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${song.artist}`)}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (songs listening room)", "Accept-Language": "en" },
      signal: AbortSignal.timeout(8000),
    });
    const html = await response.text();
    const id = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)?.[1] ?? null;
    videoCache.set(key, id);
    return id;
  } catch {
    videoCache.set(key, null);
    return null;
  }
}

export async function resolveSongVideo(title: string, artist: string) {
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`;
  return resolveVideoId({ id: "", year: 0, rank: 0, title, artist, note: "", youtubeUrl, videoId: null });
}

function songKey(song: MadeYouSong) {
  return `${song.year}|${song.title.toLowerCase()}|${song.artist.toLowerCase()}`;
}

function mergeWatchIds(topSongs: MadeYouSong[], yearSongs: MadeYouSong[]) {
  const known = new Map(yearSongs.filter((song) => song.videoId).map((song) => [songKey(song), song]));
  return topSongs.map((song) => {
    const match = known.get(songKey(song));
    if (!match?.videoId) return song;
    return { ...song, videoId: match.videoId, youtubeUrl: match.youtubeUrl };
  });
}

async function loadTopTenSongs(year: number) {
  const topUrl = topTenPageUrl(year);
  const cached = topTenHtmlCache.get(topUrl);
  let html = cached && Date.now() - cached.at < 6 * 60 * 60_000 ? cached.html : "";
  if (!html) {
    const topResponse = await fetch(topUrl, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (songs listening room)" },
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });
    if (!topResponse.ok || !isAllowedYearUrl(year, topResponse.url || topUrl, "top10")) throw new Error("Top 10 page unavailable");
    html = await topResponse.text();
    topTenHtmlCache.set(topUrl, { at: Date.now(), html });
  }
  return parseTopTenHtml(html, year);
}

export async function loadMadeYouYear(year: number): Promise<MadeYouYear> {
  if (!isMadeYouYear(year)) return fallbackYear(YEAR_MIN);
  const hit = yearCache.get(year);
  if (hit && Date.now() - hit.at < 6 * 60 * 60_000) return hit.data;
  const source = yearPageUrl(year);
  try {
    const response = await fetch(source, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (songs listening room)" },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok || !isAllowedYearUrl(year, response.url || source, "year")) throw new Error("Year page unavailable");
    const parsed = parseMadeYouHtml(await response.text(), year);
    if (parsed.fallback || parsed.songs.length === 0) throw new Error("Year page had no songs");
    let songs = parsed.songs;
    try {
      const topSongs = await loadTopTenSongs(year);
      if (topSongs.length >= 10) songs = mergeWatchIds(topSongs, parsed.songs);
    } catch {
      songs = parsed.songs;
    }
    const data = { ...parsed, songs: songs.slice(0, 140) };
    yearCache.set(year, { at: Date.now(), data });
    return data;
  } catch {
    return fallbackYear(year);
  }
}
