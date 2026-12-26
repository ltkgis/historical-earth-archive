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

export type MadeYouYear = {
  birthYear: number;
  theme: string;
  credit: string;
  source: string;
  fallback: boolean;
  songs: MadeYouSong[];
};

const yearCache = new Map<number, { at: number; data: MadeYouYear }>();
const videoCache = new Map<string, string | null>();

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

function fallbackYear(year: number): MadeYouYear {
  return {
    birthYear: year,
    theme: `Songs from the years after ${year}`,
    credit: "Songs That Made You",
    source: `https://www.summitinnnm.com/songs-that-made-you/born-in-${year}.html`,
    fallback: true,
    songs: [
      { id: `${year}-fallback-1`, year, rank: 1, title: "What a Wonderful World", artist: "Louis Armstrong", note: "Live year page unavailable. This sample keeps the Listening Room open.", youtubeUrl: "https://www.youtube.com/results?search_query=What+a+Wonderful+World+Louis+Armstrong", videoId: null },
      { id: `${year}-fallback-2`, year, rank: 2, title: "Stand by Me", artist: "Ben E. King", note: "Sample track while the year page is unreachable.", youtubeUrl: "https://www.youtube.com/results?search_query=Stand+by+Me+Ben+E.+King", videoId: null },
    ],
  };
}

export function parseMadeYouHtml(html: string, birthYear: number): MadeYouYear {
  const theme = stripTags(html.match(/<h3><strong>\d{4}:[\s\S]*?<\/strong><\/h3>/i)?.[0] ?? "") || `Born in ${birthYear}`;
  const songs: MadeYouSong[] = [];
  const pattern = /<li><h4>(\d{4})\s*[—-]\s*#(\d+):\s*<a href="([^"]+)">([\s\S]*?)<\/a>\s*[—-]\s*([\s\S]*?)<\/h4><\/li>/gi;
  let match: RegExpExecArray | null;
  const notes: { index: number; text: string }[] = [];
  const notePattern = /<\/ol>\s*<h3>([\s\S]*?)<\/h3>/gi;
  let noteMatch: RegExpExecArray | null;
  while ((noteMatch = notePattern.exec(html))) {
    const text = stripTags(noteMatch[1]);
    if (text && !/what your songs say/i.test(text) && !/hotel|book|chipmunk|cloudcroft|summit inn/i.test(text)) {
      notes.push({ index: noteMatch.index, text });
    }
  }
  while ((match = pattern.exec(html))) {
    const href = decode(match[3]);
    if (/summitinn|book|reserv/i.test(href)) continue;
    const note = [...notes].reverse().find((entry) => entry.index < match!.index)?.text ?? "";
    songs.push({
      id: `${birthYear}-${match[1]}-${match[2]}-${songs.length}`,
      year: Number(match[1]),
      rank: Number(match[2]),
      title: stripTags(match[4]),
      artist: stripTags(match[5]),
      note,
      youtubeUrl: href.startsWith("http") ? href : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${stripTags(match[4])} ${stripTags(match[5])}`)}`,
      videoId: href.match(/[?&]v=([A-Za-z0-9_-]{11})/)?.[1] ?? null,
    });
  }
  return {
    birthYear,
    theme,
    credit: "Songs That Made You",
    source: `https://www.summitinnnm.com/songs-that-made-you/born-in-${birthYear}.html`,
    fallback: songs.length === 0,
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

export async function loadMadeYouYear(year: number): Promise<MadeYouYear> {
  const hit = yearCache.get(year);
  if (hit && Date.now() - hit.at < 6 * 60 * 60_000) return hit.data;
  try {
    const response = await fetch(`https://www.summitinnnm.com/songs-that-made-you/born-in-${year}.html`, {
      headers: { "User-Agent": "HistoricalEarthArchive/1.0 (songs listening room)" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("Year page unavailable");
    const parsed = parseMadeYouHtml(await response.text(), year);
    const data = { ...parsed, songs: parsed.songs.slice(0, 25) };
    yearCache.set(year, { at: Date.now(), data });
    return data;
  } catch {
    const data = fallbackYear(year);
    yearCache.set(year, { at: Date.now(), data });
    return data;
  }
}
