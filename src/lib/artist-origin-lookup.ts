import { originCountry } from "@/lib/artist-origins";
import { normalizeCountry } from "@/lib/country-flags";

const cache = new Map<string, string | null>();
const USER_AGENT = "HistoricalEarthArchive/1.0 (educational music atlas; artist origin lookup)";

const ISO_COUNTRY: Record<string, string> = {
  US: "United States",
  GB: "United Kingdom",
  UK: "United Kingdom",
  CA: "Canada",
  IE: "Ireland",
  AU: "Australia",
  NZ: "New Zealand",
  SE: "Sweden",
  NO: "Norway",
  DK: "Denmark",
  FI: "Finland",
  IS: "Iceland",
  DE: "Germany",
  FR: "France",
  IT: "Italy",
  ES: "Spain",
  PT: "Portugal",
  NL: "Netherlands",
  BE: "Belgium",
  AT: "Austria",
  CH: "Switzerland",
  PL: "Poland",
  CZ: "Czech Republic",
  HU: "Hungary",
  RO: "Romania",
  RU: "Russia",
  UA: "Ukraine",
  GR: "Greece",
  TR: "Turkey",
  JM: "Jamaica",
  BB: "Barbados",
  TT: "Trinidad and Tobago",
  CU: "Cuba",
  PR: "Puerto Rico",
  MX: "Mexico",
  BR: "Brazil",
  AR: "Argentina",
  CO: "Colombia",
  CL: "Chile",
  PE: "Peru",
  VE: "Venezuela",
  JP: "Japan",
  CN: "China",
  KR: "South Korea",
  IN: "India",
  PH: "Philippines",
  IL: "Israel",
  EG: "Egypt",
  NG: "Nigeria",
  ZA: "South Africa",
  GH: "Ghana",
  SN: "Senegal",
  ML: "Mali",
  CV: "Cape Verde",
  GY: "Guyana",
};

function fold(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, " ");
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    cache: "no-store",
  });
  if (!response.ok) return null;
  return response.json();
}

function countryFromArea(area: { name?: string; "iso-3166-1-codes"?: string[] } | null | undefined) {
  const iso = area?.["iso-3166-1-codes"]?.[0];
  if (iso && ISO_COUNTRY[iso]) return ISO_COUNTRY[iso];
  return normalizeCountry(area?.name ?? null);
}

async function musicBrainzCountry(artist: string) {
  const data = await fetchJson(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(`artist:"${artist}"`)}&fmt=json&limit=5`);
  const hit = (data?.artists ?? []).find((row: { name?: string; score?: number }) => fold(row.name || "") === fold(artist) || (row.score ?? 0) >= 90);
  if (!hit) return null;
  return countryFromArea(hit.area) || countryFromArea(hit["begin-area"]) || normalizeCountry(hit.country ?? null);
}

async function wikidataCountry(artist: string) {
  const search = await fetchJson(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(artist)}&language=en&type=item&limit=5&format=json&origin=*`);
  const hit = (search?.search ?? []).find((row: { label?: string }) => fold(row.label || "").includes(fold(artist)) || fold(artist).includes(fold(row.label || "")));
  if (!hit?.id) return null;
  const entity = await fetchJson(`https://www.wikidata.org/wiki/Special:EntityData/${hit.id}.json`);
  const claims = entity?.entities?.[hit.id]?.claims ?? {};
  const countryId = claims.P27?.[0]?.mainsnak?.datavalue?.value?.id || claims.P495?.[0]?.mainsnak?.datavalue?.value?.id;
  if (!countryId) return null;
  const country = await fetchJson(`https://www.wikidata.org/wiki/Special:EntityData/${countryId}.json`);
  const label = country?.entities?.[countryId]?.labels?.en?.value;
  return normalizeCountry(label ?? null);
}

export async function lookupArtistOrigin(artist: string) {
  const local = originCountry(artist);
  if (local) return normalizeCountry(local);
  const key = fold(artist);
  if (!key) return null;
  if (cache.has(key)) return cache.get(key) ?? null;
  let country: string | null = null;
  try {
    country = await musicBrainzCountry(artist);
  } catch {
    country = null;
  }
  if (!country) {
    try {
      country = await wikidataCountry(artist);
    } catch {
      country = null;
    }
  }
  cache.set(key, country);
  return country;
}
