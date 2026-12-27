
export type PlaceSong = {
  id: string;
  title: string;
  artist: string;
  year: number;
  era: string;
  placeName: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  story: string;
  youtubeId: string | null;
  youtubeSearchQuery: string;
};

export type ArtistBirthplace = {
  id: string;
  artist: string;
  birthYear: number;
  genre: string;
  birthplace: string;
  country: string;
  continent: string;
  lat: number;
  lng: number;
  signatureWork: string;
  bio: string;
  youtubeId: string | null;
  youtubeSearchQuery: string;
};

export type AtlasPin = {
  id: string;
  kind: "place" | "birthplace" | "top10";
  title: string;
  artist: string;
  year: number;
  place: string;
  lat: number;
  lng: number;
  youtubeId: string | null;
  rank?: number;
  distanceMi?: number;
  genre?: string;
  country?: string;
};

export let PLACE_SONGS: PlaceSong[] = [];
export let ARTIST_BIRTHPLACES: ArtistBirthplace[] = [];
export let PLACE_REGIONS: string[] = [];

let atlasLoad: Promise<void> | null = null;

export function loadMusicAtlas() {
  atlasLoad ??= Promise.all([
    import("@/data/places_in_songs_catalog.json"),
    import("@/data/artist_birthplaces_catalog.json"),
  ]).then(([placesCatalog, birthCatalog]) => {
    PLACE_SONGS = placesCatalog.songs as PlaceSong[];
    ARTIST_BIRTHPLACES = birthCatalog.artists as ArtistBirthplace[];
    PLACE_REGIONS = [...new Set(PLACE_SONGS.map((song) => song.region))];
  });
  return atlasLoad;
}
export const ARTIST_GENRES = ["Classical", "Jazz & Blues", "Rock & Pop", "Country & Folk", "Soul, R&B & Hip-Hop", "World"];

const EARTH_MI = 3958.8;

export function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MI * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function bufferPolygon(lat: number, lng: number, miles: number, steps = 72): GeoJSON.Feature<GeoJSON.Polygon> {
  const coords: [number, number][] = [];
  const latRad = (lat * Math.PI) / 180;
  const angular = miles / EARTH_MI;
  for (let i = 0; i <= steps; i += 1) {
    const bearing = (2 * Math.PI * i) / steps;
    const lat2 = Math.asin(Math.sin(latRad) * Math.cos(angular) + Math.cos(latRad) * Math.sin(angular) * Math.cos(bearing));
    const lng2 = (lng * Math.PI) / 180 + Math.atan2(Math.sin(bearing) * Math.sin(angular) * Math.cos(latRad), Math.cos(angular) - Math.sin(latRad) * Math.sin(lat2));
    coords.push([(lng2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }
  return { type: "Feature", properties: { miles }, geometry: { type: "Polygon", coordinates: [coords] } };
}

export function findBirthplace(artist: string) {
  const needle = artist.trim().toLowerCase().replace(/^the\s+/, "");
  return ARTIST_BIRTHPLACES.find((entry) => entry.artist.toLowerCase().replace(/^the\s+/, "") === needle) ?? null;
}
