import { grokipediaPage, grokipediaSearch } from "@/lib/grokipedia";
import { fetchGrokipediaPage, stripHtml } from "@/lib/grokipedia-enrich";

export type SongNotesSection = {
  pageTitle: string;
  url: string;
  paragraphs: string[];
  credit: string;
};

export type SongNotes = {
  title: string;
  artist: string;
  year: number | null;
  song: SongNotesSection | null;
  artistBio: SongNotesSection | null;
  songSearchUrl: string;
  artistSearchUrl: string;
};

const cache = new Map<string, { at: number; data: SongNotes }>();
const pageCache = new Map<string, { title: string; html: string } | null>();

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function tokens(value: string) {
  return fold(value).split(" ").filter((word) => word.length > 2 && !["the", "and", "song", "mix"].includes(word));
}

function overlap(haystack: string, name: string) {
  const wanted = tokens(name);
  if (!wanted.length) return false;
  const hay = fold(haystack);
  const hits = wanted.filter((word) => hay.includes(word)).length;
  return hits >= Math.min(2, wanted.length) || hay.includes(fold(name));
}

function pageTitle(html: string, fallback: string) {
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const title = heading ? stripHtml(heading) : "";
  return title || fallback;
}

function pageExists(html: string | null) {
  if (!html) return false;
  if (/Article Not Found/i.test(html.slice(0, 2500))) return false;
  return /class="article-body"/i.test(html) || /Fact-checked by Grok/i.test(html);
}

function cleanParagraph(value: string) {
  return stripHtml(value)
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function leadParagraphs(html: string, count: number) {
  const start = html.search(/<div class="article-body">/i);
  const body = start >= 0 ? html.slice(start, start + 12000) : "";
  const blocks = [...body.matchAll(/<(?:span|p)\b[^>]*>([\s\S]*?)<\/(?:span|p)>/gi)]
    .map((match) => cleanParagraph(match[1]))
    .filter((part) => part.length > 70);
  return blocks.slice(0, count);
}

function songCandidates(title: string, artist: string) {
  const clean = title.trim().replace(/\s+/g, " ");
  const bare = clean.replace(/^the\s+/i, "");
  const artistName = artist.trim().replace(/\s+/g, " ");
  return [...new Set([
    clean,
    `${clean} (song)`,
    artistName ? `${clean} (${artistName} song)` : "",
    artistName ? `${clean} (${artistName})` : "",
    bare !== clean ? bare : "",
    bare !== clean ? `${bare} (song)` : "",
  ].filter(Boolean))];
}

function artistCandidates(artist: string) {
  const clean = artist.trim().replace(/\s+/g, " ");
  const bare = clean.replace(/^the\s+/i, "");
  return [...new Set([
    clean,
    bare !== clean ? bare : "",
    `${bare} (band)`,
    `${bare} (singer)`,
    `${bare} (musician)`,
  ].filter(Boolean))];
}

async function loadPage(candidate: string) {
  const key = candidate.toLowerCase();
  if (pageCache.has(key)) return pageCache.get(key) ?? null;
  const html = await fetchGrokipediaPage(candidate).catch(() => null);
  const page = html && pageExists(html) ? { title: pageTitle(html, candidate), html } : null;
  pageCache.set(key, page);
  return page;
}

function looksLikeSong(page: { title: string; html: string }, title: string, artist: string) {
  if (/disambiguation/i.test(page.title) || /^(list of|billboard)\b/i.test(page.title)) return false;
  const lead = leadParagraphs(page.html, 2).join(" ");
  const hay = `${page.title} ${lead}`;
  if (!overlap(hay, title)) return false;
  const songLike = /\b(song|single|track|ballad|recorded|released)\b/i.test(hay);
  if (!songLike) return false;
  if (artist && !overlap(hay, artist)) return false;
  return true;
}

function looksLikeArtist(page: { title: string; html: string }, artist: string) {
  if (/disambiguation/i.test(page.title) || /^(list of|billboard)\b/i.test(page.title)) return false;
  if (!overlap(page.title, artist)) return false;
  const lead = leadParagraphs(page.html, 2).join(" ");
  return /\b(singer|band|musician|songwriter|rapper|composer|group|duo|orchestra)\b/i.test(lead);
}

function sectionFrom(page: { title: string; html: string }, count: number): SongNotesSection | null {
  const paragraphs = leadParagraphs(page.html, count);
  if (!paragraphs.length) return null;
  return {
    pageTitle: page.title,
    url: grokipediaPage(page.title),
    paragraphs,
    credit: "Grokipedia",
  };
}

async function findSong(title: string, artist: string) {
  for (const candidate of songCandidates(title, artist)) {
    const page = await loadPage(candidate);
    if (!page || !looksLikeSong(page, title, artist)) continue;
    const section = sectionFrom(page, 2);
    if (section) return section;
  }
  return null;
}

async function findArtist(artist: string) {
  if (!artist) return null;
  for (const candidate of artistCandidates(artist)) {
    const page = await loadPage(candidate);
    if (!page || !looksLikeArtist(page, artist)) continue;
    const section = sectionFrom(page, 2);
    if (section) return section;
  }
  return null;
}

export async function loadSongNotes(title: string, artist: string, year: number | null): Promise<SongNotes> {
  const key = `${title}|${artist}|${year ?? ""}`.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 12 * 60 * 60_000) return hit.data;
  const song = await findSong(title, artist);
  const artistBio = await findArtist(artist);
  const data: SongNotes = {
    title,
    artist,
    year,
    song,
    artistBio,
    songSearchUrl: grokipediaSearch(`${title} ${artist}`.trim()),
    artistSearchUrl: grokipediaSearch(artist || title),
  };
  if (song || artistBio) cache.set(key, { at: Date.now(), data });
  return data;
}
