export const LITERARY_GENRES = [
  "Classic/Literary",
  "Sci-Fi/Fantasy",
  "Adventure/Western",
  "Mystery/Thriller",
  "Historical",
  "Nonfiction/Memoir",
  "Young Adult",
  "Horror",
] as const;

export type LiteraryGenre = (typeof LITERARY_GENRES)[number];

export const LITERARY_GENRE_COLORS: Record<LiteraryGenre, string> = {
  "Classic/Literary": "#7C3AED",
  "Sci-Fi/Fantasy": "#0891B2",
  "Adventure/Western": "#D97706",
  "Mystery/Thriller": "#1D4ED8",
  Historical: "#B45309",
  "Nonfiction/Memoir": "#15803D",
  "Young Adult": "#DB2777",
  Horror: "#111827",
};

export function literaryGenreColor(genre: string | null | undefined) {
  return LITERARY_GENRE_COLORS[(genre as LiteraryGenre) || "Classic/Literary"] ?? LITERARY_GENRE_COLORS["Classic/Literary"];
}

const LITERARY_GENRE_SHORT: Record<LiteraryGenre, string> = {
  "Classic/Literary": "Classic",
  "Sci-Fi/Fantasy": "Sci-Fi",
  "Adventure/Western": "Adventure",
  "Mystery/Thriller": "Mystery",
  Historical: "Historical",
  "Nonfiction/Memoir": "Memoir",
  "Young Adult": "YA",
  Horror: "Horror",
};

export function literaryGenreShort(genre: string | null | undefined) {
  return LITERARY_GENRE_SHORT[(genre as LiteraryGenre) || "Classic/Literary"] ?? "Classic";
}
