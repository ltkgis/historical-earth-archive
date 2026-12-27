export const FILM_GENRES = [
  "Action",
  "Sci-Fi",
  "Drama",
  "Comedy",
  "Western",
  "Thriller",
  "Animation",
  "Horror",
  "Adventure",
  "Classic",
] as const;

export type FilmGenre = (typeof FILM_GENRES)[number];

export const FILM_GENRE_COLORS: Record<FilmGenre, string> = {
  Action: "#DC2626",
  "Sci-Fi": "#0891B2",
  Drama: "#7C3AED",
  Comedy: "#DB2777",
  Western: "#D97706",
  Thriller: "#1D4ED8",
  Animation: "#EA580C",
  Horror: "#111827",
  Adventure: "#0F766E",
  Classic: "#78716C",
};

export function filmGenreColor(genre: string | null | undefined) {
  return FILM_GENRE_COLORS[(genre as FilmGenre) || "Classic"] ?? FILM_GENRE_COLORS.Classic;
}
