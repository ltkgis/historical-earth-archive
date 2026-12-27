import { normalizeCountry } from "@/lib/country-flags";
import { grokipediaPage } from "@/lib/grokipedia";
import { genreKey, type MusicGenre } from "@/lib/music-genres";
import type { LiteraryGenre } from "@/lib/literary-genres";

export type GrokipediaEnrichment = {
  name: string;
  country: string | null;
  musicGenre: MusicGenre | null;
  literaryGenre: LiteraryGenre | null;
  source: string;
};

const cache = new Map<string, GrokipediaEnrichment>();
const USER_AGENT = "HistoricalEarthArchive/1.0 (educational atlas; Grokipedia enrichment)";

const NATIONALITY: Record<string, string> = {
  american: "United States",
  british: "United Kingdom",
  english: "United Kingdom",
  scottish: "United Kingdom",
  welsh: "United Kingdom",
  irish: "Ireland",
  canadian: "Canada",
  australian: "Australia",
  jamaican: "Jamaica",
  french: "France",
  german: "Germany",
  italian: "Italy",
  spanish: "Spain",
  swedish: "Sweden",
  norwegian: "Norway",
  dutch: "Netherlands",
  belgian: "Belgium",
  austrian: "Austria",
  swiss: "Switzerland",
  russian: "Russia",
  polish: "Poland",
  mexican: "Mexico",
  brazilian: "Brazil",
  cuban: "Cuba",
  japanese: "Japan",
  indian: "India",
  nigerian: "Nigeria",
  "south african": "South Africa",
  barbadian: "Barbados",
  "puerto rican": "Puerto Rico",
  greek: "Greece",
  portuguese: "Portugal",
  danish: "Denmark",
  finnish: "Finland",
  czech: "Czech Republic",
  hungarian: "Hungary",
  romanian: "Romania",
  ukrainian: "Ukraine",
  chinese: "China",
  korean: "South Korea",
  israeli: "Israel",
  chilean: "Chile",
  colombian: "Colombia",
  argentine: "Argentina",
  argentinian: "Argentina",
};

function titleCandidates(name: string) {
  const cleaned = name.trim().replace(/\s+/g, " ");
  const variants = [
    cleaned,
    cleaned.replace(/\s*&\s*/g, " and "),
    cleaned.replace(/^the\s+/i, ""),
    `${cleaned.replace(/^the\s+/i, "")} (band)`,
  ];
  return [...new Set(variants)];
}

export function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

export function leadText(html: string) {
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1];
  const text = stripHtml(html);
  const heading = text.indexOf("Fact-checked");
  const lead = heading >= 0 ? text.slice(heading, heading + 900) : text.slice(0, 900);
  return `${description ?? ""} ${lead}`.trim();
}

function countryFromLead(lead: string) {
  const lower = lead.toLowerCase();
  for (const [word, country] of Object.entries(NATIONALITY)) {
    if (new RegExp(`\\b${word}\\b`).test(lower)) return country;
  }
  const born = lead.match(/\b(?:born|from|formed) in ([A-Z][A-Za-z .'-]+(?:, [A-Z][A-Za-z .'-]+)?)/);
  if (born?.[1]) {
    const tail = born[1].split(",").pop()?.trim();
    const normalized = normalizeCountry(tail);
    if (normalized && normalized !== tail) return normalized;
    if (tail && /united states|england|scotland|ireland|canada|australia/i.test(tail)) return normalizeCountry(tail);
  }
  return null;
}

function musicGenreFromLead(lead: string): MusicGenre | null {
  const lower = lead.toLowerCase();
  const rules: [RegExp, MusicGenre][] = [
    [/\b(hip[- ]hop|rap)\b/, "Hip-Hop"],
    [/\b(funk|soul|r&b|rhythm and blues|motown)\b/, "R&B"],
    [/\b(country music|country singer|country band)\b/, "Country"],
    [/\b(jazz|blues)\b/, "Jazz"],
    [/\b(folk|singer-songwriter|americana)\b/, "Folk"],
    [/\b(electronic|disco|dance music|techno|house music)\b/, "Electro"],
    [/\b(classical composer|classical music|baroque composer)\b/, "Classic"],
    [/\b(rock|punk|metal)\b/, "Rock"],
    [/\b(pop)\b/, "Pop"],
  ];
  let best: { index: number; genre: MusicGenre } | null = null;
  for (const [pattern, genre] of rules) {
    const match = lower.match(pattern);
    if (!match || match.index == null) continue;
    if (!best || match.index < best.index) best = { index: match.index, genre };
  }
  return best?.genre ?? null;
}

function literaryGenreFromLead(lead: string): LiteraryGenre | null {
  const lower = lead.toLowerCase();
  if (/\b(science fiction|sci-fi|fantasy)\b/.test(lower)) return "Sci-Fi/Fantasy";
  if (/\b(horror|gothic)\b/.test(lower)) return "Horror";
  if (/\b(mystery|thriller|detective)\b/.test(lower)) return "Mystery/Thriller";
  if (/\b(memoir|nonfiction|non-fiction|historian)\b/.test(lower)) return "Nonfiction/Memoir";
  if (/\b(young adult|juvenile fiction|children's literature)\b/.test(lower)) return "Young Adult";
  if (/\b(western|adventure)\b/.test(lower)) return "Adventure/Western";
  if (/\b(historical novel|historical fiction)\b/.test(lower)) return "Historical";
  if (/\b(novelist|poet|writer|author|literary|novel)\b/.test(lower)) return "Classic/Literary";
  return null;
}

export async function fetchGrokipediaPage(title: string) {
  const response = await fetch(grokipediaPage(title), {
    headers: { Accept: "text/html", "User-Agent": USER_AGENT },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Grokipedia returned ${response.status}`);
  return response.text();
}

export async function enrichFromGrokipedia(name: string, kind: "artist" | "author" | "director" = "artist"): Promise<GrokipediaEnrichment> {
  const key = `${kind}:${genreKey(name)}`;
  const cached = cache.get(key);
  if (cached) return cached;
  let html: string | null = null;
  let used = name;
  for (const candidate of titleCandidates(name)) {
    html = await fetchGrokipediaPage(candidate).catch(() => null);
    if (html && !/page not found|no article/i.test(html.slice(0, 1500))) {
      used = candidate;
      break;
    }
    html = null;
  }
  const lead = html ? leadText(html) : "";
  const result: GrokipediaEnrichment = {
    name,
    country: lead ? countryFromLead(lead) : null,
    musicGenre: kind === "artist" && lead ? musicGenreFromLead(lead) : null,
    literaryGenre: kind === "author" && lead ? literaryGenreFromLead(lead) : null,
    source: grokipediaPage(used),
  };
  cache.set(key, result);
  return result;
}
