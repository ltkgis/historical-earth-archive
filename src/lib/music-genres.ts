export const MUSIC_GENRES = [
  "Rock",
  "Country",
  "Pop",
  "R&B",
  "Hip-Hop",
  "Jazz",
  "Folk",
  "Electro",
  "Classic",
  "Other",
] as const;

export type MusicGenre = (typeof MUSIC_GENRES)[number];

export const GENRE_COLORS: Record<MusicGenre, string> = {
  Rock: "#DC2626",
  Country: "#D97706",
  Pop: "#DB2777",
  "R&B": "#7C3AED",
  "Hip-Hop": "#111827",
  Jazz: "#2563EB",
  Folk: "#15803D",
  Electro: "#0891B2",
  Classic: "#78716C",
  Other: "#0F766E",
};

const ARTIST_GENRE: Record<string, MusicGenre> = {
  "marty robbins": "Country",
  eagles: "Rock",
  "george strait": "Country",
  "weird al yankovic": "Pop",
  "neil young": "Folk",
  "john denver": "Folk",
  "elvis presley": "Rock",
  "glen campbell": "Country",
  "nat king cole": "Jazz",
  "waylon jennings": "Country",
  "merle haggard": "Country",
  "bruce springsteen": "Rock",
  "robert johnson": "Jazz",
  kiss: "Rock",
  "ray charles": "R&B",
  "aretha franklin": "R&B",
  "stevie wonder": "R&B",
  "marvin gaye": "R&B",
  "otis redding": "R&B",
  cream: "Rock",
  "paul mauriat": "Pop",
  "hugo montenegro": "Pop",
  "bobby goldsboro": "Pop",
  "the rascals": "Rock",
  rascals: "Rock",
  "herb alpert": "Pop",
  "archie bell & the drells": "R&B",
  "archie bell and the drells": "R&B",
  "james brown": "R&B",
  "sly and the family stone": "R&B",
  "sly & the family stone": "R&B",
  "sly stone": "R&B",
  "earth wind & fire": "R&B",
  "earth, wind & fire": "R&B",
  "kool & the gang": "R&B",
  "parliament": "R&B",
  "funkadelic": "R&B",
  "george clinton": "R&B",
  "isley brothers": "R&B",
  "temptations": "R&B",
  "four tops": "R&B",
  "supremes": "R&B",
  "gladys knight & the pips": "R&B",
  "al green": "R&B",
  "curtis mayfield": "R&B",
  "isaac hayes": "R&B",
  "barry white": "R&B",
  "teddy pendergrass": "R&B",
  "luther vandross": "R&B",
  "whitney houston": "R&B",
  "anita baker": "R&B",
  "prince": "Pop",
  "michael jackson": "Pop",
  "janet jackson": "Pop",
  "madonna": "Pop",
  "bee gees": "Electro",
  "donna summer": "Electro",
  "chic": "Electro",
  "kc and the sunshine band": "Electro",
  "gloria gaynor": "Electro",
  "kraftwerk": "Electro",
  "daft punk": "Electro",
  "chuck berry": "Rock",
  "beatles": "Rock",
  "rolling stones": "Rock",
  "led zeppelin": "Rock",
  "pink floyd": "Rock",
  "queen": "Rock",
  "the who": "Rock",
  "jimi hendrix": "Rock",
  "doors": "Rock",
  "aerosmith": "Rock",
  "van halen": "Rock",
  "ac/dc": "Rock",
  "u2": "Rock",
  "nirvana": "Rock",
  "pearl jam": "Rock",
  "johnny cash": "Country",
  "willie nelson": "Country",
  "dolly parton": "Country",
  "kenny rogers": "Country",
  "alabama": "Country",
  "garth brooks": "Country",
  "brooks & dunn": "Country",
  "reba mcentire": "Country",
  "hank williams": "Country",
  "patsy cline": "Country",
  "loretta lynn": "Country",
  "bob dylan": "Folk",
  "joan baez": "Folk",
  "peter, paul and mary": "Folk",
  "simon & garfunkel": "Folk",
  "james taylor": "Folk",
  "joni mitchell": "Folk",
  "carole king": "Pop",
  "carpenters": "Pop",
  "barry manilow": "Pop",
  "neil diamond": "Pop",
  "elton john": "Pop",
  "billy joel": "Pop",
  "lionel richie": "Pop",
  "phil collins": "Pop",
  "hall & oates": "Pop",
  "daryl hall & john oates": "Pop",
  "abba": "Pop",
  "eminem": "Hip-Hop",
  "jay-z": "Hip-Hop",
  "tupac shakur": "Hip-Hop",
  "notorious b.i.g.": "Hip-Hop",
  "dr. dre": "Hip-Hop",
  "snoop dogg": "Hip-Hop",
  "ll cool j": "Hip-Hop",
  "run-d.m.c.": "Hip-Hop",
  "beastie boys": "Hip-Hop",
  "public enemy": "Hip-Hop",
  "n.w.a": "Hip-Hop",
  "louis armstrong": "Jazz",
  "duke ellington": "Jazz",
  "ella fitzgerald": "Jazz",
  "billie holiday": "Jazz",
  "miles davis": "Jazz",
  "john coltrane": "Jazz",
  "dave brubeck": "Jazz",
  "glenn miller": "Jazz",
  "benny goodman": "Jazz",
  "count basie": "Jazz",
  "frank sinatra": "Pop",
  "tony bennett": "Pop",
  "bing crosby": "Pop",
  "bach": "Classic",
  "johann sebastian bach": "Classic",
  "mozart": "Classic",
  "wolfgang amadeus mozart": "Classic",
  "beethoven": "Classic",
  "ludwig van beethoven": "Classic",
  "chopin": "Classic",
  "frederic chopin": "Classic",
  "vivaldi": "Classic",
  "antonio vivaldi": "Classic",
  "handel": "Classic",
  "george frideric handel": "Classic",
  "haydn": "Classic",
  "joseph haydn": "Classic",
  "schubert": "Classic",
  "franz schubert": "Classic",
  "brahms": "Classic",
  "johannes brahms": "Classic",
  "tchaikovsky": "Classic",
  "pyotr ilyich tchaikovsky": "Classic",
  "rachmaninoff": "Classic",
  "debussy": "Classic",
  "claude debussy": "Classic",
  "bob marley & the wailers": "Other",
  "bob marley": "Other",
  "ub40": "Other",
};

const CLASSICAL_HINT = /\b(bach|mozart|beethoven|chopin|vivaldi|handel|haydn|schubert|brahms|tchaikovsky|rachmaninoff|debussy|liszt|mahler|wagner|verdi|puccini|stravinsky|bartok|sibelius|grieg|mendelssohn|schumann|dvorak|ravel|satie|paganini|corelli|telemann|purcell|monteverdi)\b/;

export function genreKey(artist: string) {
  return artist
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/["']/g, "")
    .trim()
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/\s+/g, " ");
}

export function localGenreForArtist(artist: string): MusicGenre | null {
  const key = genreKey(artist);
  if (ARTIST_GENRE[key]) return ARTIST_GENRE[key];
  const lead = key.split(/\s+(?:featuring|feat\.?|with|&|and|x|\/)\s+|,\s+/)[0]?.trim();
  if (lead && ARTIST_GENRE[lead]) return ARTIST_GENRE[lead];
  if (CLASSICAL_HINT.test(key)) return "Classic";
  return null;
}

export function genreFromCatalog(genre: string | null | undefined, artist = "", year = 0): MusicGenre {
  const mapped = localGenreForArtist(artist);
  if (mapped) return mapped;
  if (genre === "Classical") return "Classic";
  if (genre === "World") return "Other";
  if (genre === "Jazz & Blues") return "Jazz";
  if (genre === "Country & Folk") return "Country";
  if (genre === "Soul, R&B & Hip-Hop") return year >= 1980 ? "Hip-Hop" : "R&B";
  if (genre === "Rock & Pop") return "Rock";
  return "Other";
}

export function genreForArtist(artist: string, catalogGenre?: string | null, year = 0): MusicGenre {
  return genreFromCatalog(catalogGenre, artist, year);
}

export function genreColor(genre: string | null | undefined) {
  const normalized = normalizeGenreLabel(genre);
  return GENRE_COLORS[normalized] ?? GENRE_COLORS.Other;
}

export function normalizeGenreLabel(genre: string | null | undefined): MusicGenre {
  if (!genre) return "Other";
  if ((MUSIC_GENRES as readonly string[]).includes(genre)) return genre as MusicGenre;
  if (genre === "R&B/Soul" || genre === "Soul" || genre === "Funk") return "R&B";
  if (genre === "Jazz/Blues") return "Jazz";
  if (genre === "Folk/Americana") return "Folk";
  if (genre === "Electronic/Dance") return "Electro";
  if (genre === "Classical/Other" || genre === "Classical") return "Classic";
  return "Other";
}
