import {
  ALTERATION_FLAGS,
  DATE_PRECISIONS,
  LICENSES,
  MEDIA_TYPES,
  ORIGINAL_FORMATS,
  SUBJECT_TAGS,
  VERIFICATION_STATUSES,
  CATEGORY_IDS,
} from "./types";

const ALLOWED_EMBED_HOSTS = new Set([
  "archive.org",
  "www.archive.org",
  "www.youtube.com",
  "youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

const ALLOWED_LINK_HOSTS = new Set([
  ...ALLOWED_EMBED_HOSTS,
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "www.loc.gov",
  "loc.gov",
  "tile.loc.gov",
  "www.usgs.gov",
  "usgs.gov",
  "catalog.archives.gov",
  "www.archives.gov",
]);

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function optionalNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function yearFromDate(value: string): number | null {
  const match = value.match(/(\d{4})/);
  if (!match) return null;
  const year = Number(match[1]);
  if (year < 1826 || year > new Date().getFullYear()) return null;
  return year;
}

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedPublicUrl(value: string): boolean {
  if (!isHttpsUrl(value)) return false;
  const host = new URL(value).hostname.toLowerCase();
  return ALLOWED_LINK_HOSTS.has(host) || host.endsWith(".wikimedia.org") || host.endsWith(".archive.org");
}

export function toEmbedUrl(value: string): string | null {
  if (!isHttpsUrl(value)) return null;
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_EMBED_HOSTS.has(host) && !host.endsWith(".archive.org")) return null;
  if (host.includes("youtube") || host === "youtu.be") {
    const id =
      host === "youtu.be"
        ? url.pathname.replace("/", "")
        : url.searchParams.get("v") || url.pathname.split("/").pop() || "";
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  const parts = url.pathname.split("/").filter(Boolean);
  const id = parts[0] === "details" || parts[0] === "embed" ? parts[1] : parts[0];
  if (!id || !/^[A-Za-z0-9._-]+$/.test(id)) return null;
  return `https://archive.org/embed/${id}`;
}

export function parseTags(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\s]+/)
      : [];
  const tags = raw
    .map((tag) => String(tag).trim().toLowerCase())
    .filter((tag): tag is (typeof SUBJECT_TAGS)[number] =>
      (SUBJECT_TAGS as readonly string[]).includes(tag),
    );
  return [...new Set(tags)];
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function requireOneOf<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export const enums = {
  ALTERATION_FLAGS,
  DATE_PRECISIONS,
  LICENSES,
  MEDIA_TYPES,
  ORIGINAL_FORMATS,
  SUBJECT_TAGS,
  VERIFICATION_STATUSES,
  CATEGORY_IDS,
};

export function sniffImage(bytes: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}
