import { readJpegExif } from "./exif";
import { detectRegion, extractPlaceNames, geocodeName } from "./geoparse";
import { loadSubstackArticle } from "./substack";

export type ArticlePhoto = {
  url: string;
  caption: string;
  alt: string;
  paragraph: string;
  lat: number | null;
  lng: number | null;
  source: "exif" | "caption" | "stop" | "unplaced";
  keep: boolean;
};

const IMAGE_HOSTS = ["substackcdn.com", "substack.com", "amazonaws.com", "pbs.twimg.com"];

function allowedImage(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && IMAGE_HOSTS.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

export function extractArticlePhotos(html: string): ArticlePhoto[] {
  const photos: ArticlePhoto[] = [];
  const pattern = /<figure[\s\S]*?<\/figure>|<img\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html))) {
    const block = match[0];
    const src = block.match(/<img\b[^>]*\ssrc="([^"]+)"/i)?.[1] ?? "";
    if (!allowedImage(src) || photos.some((photo) => photo.url === src)) continue;
    const alt = block.match(/\salt="([^"]*)"/i)?.[1] ?? "";
    const caption = block.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() ?? "";
    const before = html.slice(Math.max(0, match.index - 800), match.index).replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim();
    const paragraph = before.split(/(?<=[.!?])\s+/).slice(-1)[0]?.slice(0, 220) ?? "";
    photos.push({ url: src, caption, alt, paragraph, lat: null, lng: null, source: "unplaced", keep: true });
  }
  return photos;
}

async function exifPoint(url: string) {
  if (!allowedImage(url)) return null;
  try {
    const response = await fetch(url, { headers: { "User-Agent": "HistoricalEarthArchive/1.0 (photo locate)" }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("jpeg") && !type.includes("jpg")) return null;
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 4_000_000) return null;
    const fix = readJpegExif(buffer);
    if (fix.lat === undefined || fix.lon === undefined) return null;
    return { lat: fix.lat, lng: fix.lon };
  } catch {
    return null;
  }
}

export async function geolocateArticlePhotos(
  photos: ArticlePhoto[],
  text: string,
  stops: { name: string; lat: number; lng: number }[],
) {
  const region = detectRegion(text);
  const located: ArticlePhoto[] = [];
  for (const photo of photos.slice(0, 12)) {
    const exif = await exifPoint(photo.url);
    if (exif) {
      located.push({ ...photo, lat: exif.lat, lng: exif.lng, source: "exif" });
      continue;
    }
    const captionText = `${photo.caption} ${photo.alt}`.trim();
    const name = extractPlaceNames(captionText)[0];
    if (name) {
      const point = await geocodeName(name, region);
      if (point) {
        located.push({ ...photo, lat: point.lat, lng: point.lng, source: "caption" });
        continue;
      }
    }
    const haystack = `${photo.paragraph} ${photo.caption} ${photo.alt}`.toLowerCase();
    const stop = [...stops].reverse().find((entry) => haystack.includes(entry.name.toLowerCase().split(",")[0])) ?? stops[0];
    if (stop) located.push({ ...photo, lat: stop.lat, lng: stop.lng, source: "stop" });
    else located.push(photo);
  }
  return located;
}

export async function photosForSubstack(url: string, stops: { name: string; lat: number; lng: number }[]) {
  const article = await loadSubstackArticle(url);
  return geolocateArticlePhotos(extractArticlePhotos(article.html), article.text, stops);
}

export function parseXStatusUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return null;
    if (!["x.com", "twitter.com", "www.x.com"].includes(url.hostname)) return null;
    const match = url.pathname.match(/^\/[A-Za-z0-9_]+\/status\/(\d+)\/?$/);
    if (!match) return null;
    return { id: match[1], url: `https://x.com/LTKAK/status/${match[1]}` };
  } catch {
    return null;
  }
}

export async function photosForX(url: string, stops: { name: string; lat: number; lng: number }[]) {
  const parsed = parseXStatusUrl(url);
  if (!parsed) throw new Error("Paste a public X status URL.");
  const response = await fetch(parsed.url, {
    headers: { "User-Agent": "HistoricalEarthArchive/1.0 (article photos)" },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  const finalHost = new URL(response.url).hostname;
  if (!["x.com", "twitter.com", "www.x.com"].includes(finalHost)) throw new Error("X redirected off the public status page.");
  const html = await response.text();
  const photos = extractArticlePhotos(html);
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");
  return geolocateArticlePhotos(photos, text, stops);
}
