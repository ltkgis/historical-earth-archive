import { bookAuthor, storyStops } from "@/lib/stories";
import type { MediaItem } from "@/lib/types";

export type BookChapter = {
  title: string;
  excerpt: string;
  stopIndex: number;
};

export type BookPhoto = {
  url: string;
  caption: string;
  alt: string;
  lat: number;
  lng: number;
  keep: true;
};

export type BookReader = {
  author: string;
  sourceUrl: string | null;
  chapters: BookChapter[];
  photos: BookPhoto[];
  note: string;
};

const AUTHORS = "Historical Earth Archive book reader";

function gutenbergId(url: string | null) {
  if (!url) return null;
  return url.match(/gutenberg\.org\/(?:ebooks|files|cache\/epub)\/(\d+)/)?.[1] ?? null;
}

async function fetchText(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": AUTHORS, Accept: "text/plain" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Book text returned ${response.status}`);
  return response.text();
}

async function gutenbergText(id: string) {
  const urls = [
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
    `https://www.gutenberg.org/files/${id}/${id}-0.txt`,
    `https://www.gutenberg.org/files/${id}/${id}.txt`,
  ];
  let last = "Book text unavailable";
  for (const url of urls) {
    try {
      const text = await fetchText(url);
      if (text.length > 400) return text;
    } catch (error) {
      last = error instanceof Error ? error.message : last;
    }
  }
  throw new Error(last);
}

function cleanExcerpt(text: string) {
  return text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function splitChapters(text: string) {
  const body = text.replace(/\r/g, "");
  const start = body.search(/\*\*\* START OF (THE|THIS) PROJECT GUTENBERG/i);
  const end = body.search(/\*\*\* END OF (THE|THIS) PROJECT GUTENBERG/i);
  const core = body.slice(start >= 0 ? body.indexOf("\n", start) + 1 : 0, end >= 0 ? end : undefined);
  const matches = [...core.matchAll(/^(?:CHAPTER|Chapter)\s+[^\n]{0,80}$/gm)];
  if (!matches.length) {
    return [{ title: "Opening passage", excerpt: cleanExcerpt(core.slice(0, 12000)) }];
  }
  const chapters = matches.map((match, index) => {
    const from = match.index ?? 0;
    const to = matches[index + 1]?.index ?? core.length;
    const block = core.slice(from, to);
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const subtitle = lines[1] && lines[1].length < 140 && /[—–-]/.test(lines[1]) && !/[.!?]"?$/.test(lines[1]) ? lines[1] : "";
    const bodyStart = subtitle ? 2 : 1;
    return {
      title: subtitle ? `${lines[0]} ${subtitle}` : (lines[0] || `Chapter ${index + 1}`),
      excerpt: cleanExcerpt(lines.slice(bodyStart).join("\n\n")),
    };
  });
  const readable = chapters.filter((chapter) => chapter.excerpt.length > 280);
  const source = readable.length ? readable : chapters.filter((chapter) => chapter.excerpt.length > 40);
  const firstBody = source.findIndex((chapter) => /^(?:CHAPTER|Chapter)\s+(?:I|1)\b/.test(chapter.title));
  return firstBody > 0 ? source.slice(firstBody) : source;
}

function placeToken(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").find((part) => part.length > 3) ?? name.toLowerCase();
}

function assignStops(chapters: { title: string; excerpt: string }[], stops: { name: string }[]): BookChapter[] {
  if (!stops.length) {
    return chapters.map((chapter) => ({ ...chapter, stopIndex: 0 }));
  }
  return chapters.map((chapter, chapterIndex) => {
    const haystack = `${chapter.title} ${chapter.excerpt}`.toLowerCase();
    const matched = stops.findIndex((stop) => haystack.includes(placeToken(stop.name)));
    const stopIndex = matched >= 0
      ? matched
      : Math.min(stops.length - 1, Math.round((chapterIndex / Math.max(chapters.length - 1, 1)) * (stops.length - 1)));
    return { title: chapter.title, excerpt: chapter.excerpt, stopIndex };
  });
}

async function wikiPhoto(place: string, lat: number, lng: number): Promise<BookPhoto | null> {
  const queries = [place, place.split(",")[0]?.trim()].filter((value, index, all): value is string => Boolean(value) && all.indexOf(value) === index);
  for (const query of queries) {
    try {
      const response = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, {
        headers: { "User-Agent": AUTHORS, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      const data = await response.json() as { thumbnail?: { source?: string }; title?: string; description?: string };
      const url = data.thumbnail?.source;
      if (!url) continue;
      return {
        url,
        caption: data.title || place,
        alt: data.description || place,
        lat,
        lng,
        keep: true,
      };
    } catch {
      // Try the shorter place name next.
    }
  }
  return null;
}

export async function loadBookReader(item: MediaItem): Promise<BookReader> {
  const stops = storyStops(item);
  const sourceUrl = item.gutenberg_url || item.source_url;
  const photos = (await Promise.all(stops.map((stop) => wikiPhoto(stop.name, stop.lat, stop.lng)))).filter((photo): photo is BookPhoto => Boolean(photo));
  const id = gutenbergId(sourceUrl);
  if (!id) {
    return {
      author: bookAuthor(item),
      sourceUrl,
      chapters: stops.map((stop, stopIndex) => ({ title: stop.name, excerpt: stop.snippet || item.excerpt || item.description || stop.name, stopIndex })),
      photos,
      note: sourceUrl ? "" : "No public book link is stored for this title. The reader shows the archive stops.",
    };
  }
  try {
    const chapters = assignStops(splitChapters(await gutenbergText(id)), stops);
    return { author: bookAuthor(item), sourceUrl, chapters, photos, note: "" };
  } catch {
    return {
      author: bookAuthor(item),
      sourceUrl,
      chapters: stops.map((stop, stopIndex) => ({ title: stop.name, excerpt: stop.snippet || item.description || stop.name, stopIndex })),
      photos,
      note: "The full book text could not be loaded. Showing the archive chapter stops.",
    };
  }
}
