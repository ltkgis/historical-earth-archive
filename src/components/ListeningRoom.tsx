"use client";

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MediaItem } from "@/lib/types";
import type { MadeYouSong, MadeYouYear } from "@/lib/songs-that-made-you";
import type { SongContext } from "@/lib/song-context";
import type { SongNotes } from "@/lib/song-notes";
import { ARTIST_BIRTHPLACES, ARTIST_GENRES, PLACE_REGIONS, PLACE_SONGS, findBirthplace, loadMusicAtlas, milesBetween, type AtlasPin } from "@/lib/music-atlas";
import { originCountry } from "@/lib/artist-origins";
import { flagBackground } from "@/lib/country-flags";
import { genreColor, genreForArtist, localGenreForArtist } from "@/lib/music-genres";
import { grokipediaSearch } from "@/lib/grokipedia";
import { GrokMark } from "./BrandPills";

type LifeSong = {
  id: string;
  title: string;
  artist: string;
  year: number | null;
  place: string;
  note: string;
  lat: number | null;
  lng: number | null;
  youtubeId: string | null;
};

const TOP10_KEY = "hea-top-10";

const TABS = [
  { id: "silent", label: "Silent 1928–45", year: 1935 },
  { id: "boomer", label: "Boomer 1946–64", year: 1955 },
  { id: "genx", label: "Gen X 1965–80", year: 1972 },
  { id: "millennial", label: "Millennial 1981–96", year: 1988 },
  { id: "places", label: "Places in Songs", year: 0 },
  { id: "top10", label: "My Top 10", year: 0 },
] as const;

function generationFor(year: number) {
  if (year <= 1945) return "silent";
  if (year <= 1964) return "boomer";
  if (year <= 1980) return "genx";
  return "millennial";
}

function topTenSongs(songs: MadeYouSong[], birthYear: number) {
  const ranked = songs
    .filter((song) => song.year === birthYear && song.rank >= 1 && song.rank <= 10)
    .sort((a, b) => a.rank - b.rank);
  const unique: MadeYouSong[] = [];
  const seen = new Set<number>();
  for (const song of ranked) {
    if (seen.has(song.rank)) continue;
    seen.add(song.rank);
    unique.push(song);
  }
  if (unique.length >= 10) return unique.slice(0, 10);
  return [...songs].sort((a, b) => a.rank - b.rank || a.year - b.year).slice(0, 10);
}

function countryForArtist(artist: string) {
  return findBirthplace(artist)?.country || originCountry(artist);
}

export const ListeningRoom = memo(function ListeningRoom({
  birthYear,
  onBirthYear,
  placesSongs,
  player,
  onHome,
  onPickPlacesSong,
  onContext,
  bufferCenter = null,
  onAtlasMap,
  onAtlasFocus,
  onBufferClear,
  onPhoneSongView,
  onStopPlayback,
  onMapBrowse,
  tabRequest = null,
  atlasRequest = null,
  artistFilterId = null,
  playAtlasId = null,
  onClearArtistFilter,
  madeYouMode = "songs",
  onMadeYouMode,
}: {
  birthYear: number;
  onBirthYear: (year: number) => void;
  placesSongs: MediaItem[];
  player: ReactNode;
  onHome: () => void;
  onPickPlacesSong: (song: MediaItem) => void;
  onContext: (context: SongContext | null, song: { title: string; artist: string; videoId: string | null; cues: MediaItem["place_cues"]; rank?: number }) => void;
  bufferCenter?: { lat: number; lng: number } | null;
  onAtlasMap?: (state: { pins: AtlasPin[]; buffer: { lat: number; lng: number; miles: number } | null; pickMode: boolean }) => void;
  onAtlasFocus?: (pin: AtlasPin) => void;
  onBufferClear?: () => void;
  onPhoneSongView?: (state: { open: boolean; zone: "video" | "map"; target: { lat: number; lng: number } | null }) => void;
  onStopPlayback?: () => void;
  onMapBrowse?: (state: { open: boolean; target: { lat: number; lng: number } | null }) => void;
  tabRequest?: (typeof TABS)[number]["id"] | null;
  atlasRequest?: "places" | "birthplaces" | "both" | null;
  artistFilterId?: string | null;
  playAtlasId?: string | null;
  onClearArtistFilter?: () => void;
  madeYouMode?: "songs" | "books" | "movies";
  onMadeYouMode?: (mode: "songs" | "books" | "movies") => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(generationFor(birthYear));
  const [yearData, setYearData] = useState<MadeYouYear | null>(null);
  const [selected, setSelected] = useState<MadeYouSong | null>(null);
  const [context, setContext] = useState<SongContext | null>(null);
  const [notes, setNotes] = useState<SongNotes | null>(null);
  const [notesLoading, setNotesLoading] = useState(false);
  const notesRequest = useRef(0);
  const contextRequest = useRef(0);
  const onAtlasMapRef = useRef(onAtlasMap);
  onAtlasMapRef.current = onAtlasMap;
  const [autoScroll, setAutoScroll] = useState(true);
  const [enrichment, setEnrichment] = useState<Record<string, { country: string | null; musicGenre: string | null }>>({});
  const [atlasMode, setAtlasMode] = useState<"places" | "birthplaces" | "both">("places");
  useEffect(() => {
    if (tabRequest) setTab(tabRequest);
  }, [tabRequest]);
  useEffect(() => {
    if (atlasRequest) setAtlasMode(atlasRequest);
  }, [atlasRequest]);
  const [atlasReady, setAtlasReady] = useState(PLACE_SONGS.length > 0);
  const [genre, setGenre] = useState("All");
  const [region, setRegion] = useState("All");
  const [bufferOn, setBufferOn] = useState(false);
  const [bufferMiles, setBufferMiles] = useState(100);
  const [lifeSongs, setLifeSongs] = useState<LifeSong[]>([]);
  const [customSong, setCustomSong] = useState({ title: "", artist: "", year: "", place: "", note: "" });
  const [shareNote, setShareNote] = useState("");
  const [askPill, setAskPill] = useState<{ text: string; top: number; left: number } | null>(null);
  const notesRef = useRef<HTMLDivElement | null>(null);
  const manualScroll = useRef(false);
  const [phonePlayer, setPhonePlayer] = useState(false);
  const [songViewOpen, setSongViewOpen] = useState(false);
  const [mapBrowse, setMapBrowse] = useState(false);
  const [songZone, setSongZone] = useState<"video" | "map">("video");
  const [videoLoading, setVideoLoading] = useState(false);
  const [mapTarget, setMapTarget] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 768px)");
    const apply = () => setPhonePlayer(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  useEffect(() => {
    if (!songViewOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSongView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [songViewOpen]);
  useEffect(() => {
    onPhoneSongView?.({ open: phonePlayer && songViewOpen, zone: songZone, target: mapTarget });
  }, [phonePlayer, songViewOpen, songZone, mapTarget, onPhoneSongView]);

  function closeSongView() {
    setSongViewOpen(false);
    setSongZone("video");
    onStopPlayback?.();
  }
  function songMapTarget() {
    if (!selected) return mapTarget;
    const birth = findBirthplace(selected.artist);
    if (birth) return { lat: birth.lat, lng: birth.lng };
    if (mapTarget) return mapTarget;
    if (context?.hometownLat != null && context.hometownLng != null) return { lat: context.hometownLat, lng: context.hometownLng };
    return null;
  }
  function openMapBrowse() {
    setMapBrowse(true);
    const atlasTarget = selected && Number.isFinite(mapTarget?.lat) && Number.isFinite(mapTarget?.lng)
      ? mapTarget
      : songMapTarget();
    onMapBrowse?.({ open: true, target: atlasTarget });
  }
  function closeMapBrowse() {
    setMapBrowse(false);
    onMapBrowse?.({ open: false, target: null });
  }
  function openSongView() {
    setSongZone("video");
    setSongViewOpen(true);
  }

  useEffect(() => {
    if (tab === "places") return;
    let cancelled = false;
    fetch(`/api/songs-year?year=${birthYear}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setYearData((current) => {
          const incomingReal = Boolean(data?.songs?.length) && data.fallback !== true && data.birthYear === birthYear;
          if (incomingReal) return data;
          if (current && current.birthYear === birthYear && current.fallback !== true && current.songs.length > 0) return current;
          return data?.songs ? data : current;
        });
      })
      .catch(() => {
        if (cancelled) return;
        setYearData((current) => (current && current.birthYear === birthYear && current.fallback !== true ? current : null));
      });
    return () => {
      cancelled = true;
    };
  }, [birthYear, tab]);

  useEffect(() => {
    if (!autoScroll || manualScroll.current) return;
    const node = notesRef.current;
    if (!node) return;
    const timer = window.setInterval(() => {
      if (!autoScroll || manualScroll.current) return;
      if (node.scrollTop + node.clientHeight >= node.scrollHeight - 4) return;
      node.scrollTop += 1;
    }, 80);
    return () => window.clearInterval(timer);
  }, [autoScroll, selected, context, notes, notesLoading]);

  const songs = useMemo(() => topTenSongs(yearData?.songs ?? [], birthYear), [yearData, birthYear]);
  useEffect(() => {
    let cancelled = false;
    const names = [...new Set(songs.map((song) => song.artist))];
    for (const name of names) {
      const needsCountry = !countryForArtist(name);
      const needsGenre = !localGenreForArtist(name);
      if (!needsCountry && !needsGenre) continue;
      void fetch(`/api/grokipedia-enrich?kind=artist&name=${encodeURIComponent(name)}`)
        .then((res) => res.json())
        .then(async (data) => {
          let country = typeof data?.country === "string" ? data.country : null;
          if (!country && needsCountry) {
            const fallback = await fetch(`/api/artist-origin?artist=${encodeURIComponent(name)}`).then((res) => res.json()).catch(() => null);
            country = typeof fallback?.country === "string" ? fallback.country : null;
          }
          if (cancelled) return;
          setEnrichment((current) => ({
            ...current,
            [name]: {
              country,
              musicGenre: typeof data?.musicGenre === "string" ? data.musicGenre : null,
            },
          }));
        })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [songs]);
  const madeYouHref = tab === "places" || tab === "top10"
    ? "https://www.summitinnnm.com/songs-that-made-you.html"
    : `https://www.summitinnnm.com/songs-that-made-you/born-in-${birthYear}.html`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TOP10_KEY) || "[]") as LifeSong[];
      if (Array.isArray(saved)) setLifeSongs(saved.slice(0, 10));
    } catch {
      setLifeSongs([]);
    }
    const shared = new URLSearchParams(window.location.search).get("top10");
    if (!shared) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(shared)) as LifeSong[];
      if (Array.isArray(parsed) && parsed.length) setLifeSongs(parsed.slice(0, 10));
    } catch {
      setShareNote("That shared Top 10 link could not be read.");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(TOP10_KEY, JSON.stringify(lifeSongs.slice(0, 10)));
  }, [lifeSongs]);

  useEffect(() => {
    let cancelled = false;
    loadMusicAtlas().then(() => {
      if (!cancelled) setAtlasReady(true);
    }).catch(() => {
      if (!cancelled) setAtlasReady(false);
    });
    return () => { cancelled = true; };
  }, []);

  const atlasPins = useMemo(() => {
    const pins: AtlasPin[] = [];
    if (tab === "places" && (atlasMode === "places" || atlasMode === "both")) {
      for (const song of PLACE_SONGS) {
        if (region !== "All" && song.region !== region) continue;
        pins.push({ id: song.id, kind: "place", title: song.title, artist: song.artist, year: song.year, place: song.placeName, lat: song.lat, lng: song.lng, youtubeId: song.youtubeId, genre: genreForArtist(song.artist, findBirthplace(song.artist)?.genre, song.year), country: findBirthplace(song.artist)?.country || originCountry(song.artist) || song.country || undefined });
      }
    }
    if ((tab === "places" && (atlasMode === "birthplaces" || atlasMode === "both")) || mapBrowse) {
      for (const artist of ARTIST_BIRTHPLACES) {
        if (genre !== "All" && artist.genre !== genre) continue;
        pins.push({ id: artist.id, kind: "birthplace", title: artist.signatureWork, artist: artist.artist, year: artist.birthYear, place: artist.birthplace, lat: artist.lat, lng: artist.lng, youtubeId: artist.youtubeId, genre: genreForArtist(artist.artist, artist.genre, artist.birthYear), country: artist.country });
      }
    }
    if (tab === "top10") {
      lifeSongs.forEach((song, index) => {
        if (song.lat === null || song.lng === null) return;
        pins.push({ id: song.id, kind: "top10", title: song.title, artist: song.artist, year: song.year ?? 0, place: song.place, lat: song.lat, lng: song.lng, youtubeId: song.youtubeId, rank: index + 1 });
      });
    }
    if (bufferCenter && (tab === "places" || tab === "top10")) {
      return pins
        .map((pin) => ({ ...pin, distanceMi: milesBetween(bufferCenter.lat, bufferCenter.lng, pin.lat, pin.lng) }))
        .filter((pin) => (pin.distanceMi ?? 0) <= bufferMiles)
        .sort((a, b) => (a.distanceMi ?? 0) - (b.distanceMi ?? 0));
    }
    return pins;
  }, [tab, atlasMode, region, genre, bufferCenter, bufferMiles, lifeSongs, atlasReady, mapBrowse]);

  const visibleAtlasPins = useMemo((): AtlasPin[] => {
    if (!artistFilterId) return atlasPins;
    const artist = ARTIST_BIRTHPLACES.find((entry) => entry.id === artistFilterId);
    if (!artist) return atlasPins.filter((pin) => pin.id === artistFilterId);
    const needle = artist.artist.toLowerCase().replace(/^the\s+/, "");
    const birth = atlasPins.filter((pin) => pin.kind === "birthplace" && pin.id === artist.id);
    const songs = PLACE_SONGS.filter((song) => song.artist.toLowerCase().replace(/^the\s+/, "") === needle).map((song) => ({
      id: song.id,
      kind: "place" as const,
      title: song.title,
      artist: song.artist,
      year: song.year,
      place: song.placeName,
      lat: song.lat,
      lng: song.lng,
      youtubeId: song.youtubeId,
      genre: genreForArtist(song.artist, findBirthplace(song.artist)?.genre, song.year),
      country: findBirthplace(song.artist)?.country || originCountry(song.artist) || song.country || undefined,
    }));
    const archive = placesSongs.filter((song) => song.title.toLowerCase().includes(needle) || (song.excerpt || "").toLowerCase().includes(needle)).map((song) => ({
      id: song.id,
      kind: "place" as const,
      title: song.title,
      artist: artist.artist,
      year: song.capture_year ?? 0,
      place: song.related_places[0]?.name || artist.birthplace,
      lat: song.lat ?? artist.lat,
      lng: song.lon ?? artist.lng,
      youtubeId: song.youtube_id,
    }));
    const seen = new Set<string>();
    return [...birth, ...songs, ...archive].filter((pin) => {
      if (seen.has(pin.id)) return false;
      seen.add(pin.id);
      return true;
    });
  }, [artistFilterId, atlasPins, placesSongs, atlasReady]);

  useEffect(() => {
    onAtlasMapRef.current?.({
      pins: tab === "places" || tab === "top10" || mapBrowse ? atlasPins : [],
      buffer: bufferCenter && bufferOn ? { ...bufferCenter, miles: bufferMiles } : null,
      pickMode: bufferOn && (tab === "places" || tab === "top10"),
    });
  }, [atlasPins, bufferCenter, bufferMiles, bufferOn, tab, mapBrowse]);

  async function loadNotes(title: string, artist: string, year: number | null) {
    const requestId = notesRequest.current + 1;
    notesRequest.current = requestId;
    setNotes(null);
    setNotesLoading(true);
    const params = new URLSearchParams({ title, artist });
    if (year) params.set("year", String(year));
    const data = await fetch(`/api/song-notes?${params}`).then((res) => res.json()).catch(() => null);
    if (notesRequest.current !== requestId) return;
    setNotes(data?.title ? data : null);
    setNotesLoading(false);
  }

  async function pickSong(song: MadeYouSong) {
    const requestId = contextRequest.current + 1;
    contextRequest.current = requestId;
    setSelected(song);
    setContext(null);
    setMapTarget(null);
    openSongView();
    setVideoLoading(!song.videoId);
    manualScroll.current = false;
    void loadNotes(song.title, song.artist, song.year);
    let videoId = song.videoId;
    if (!videoId) {
      const video = await fetch(`/api/songs-that-made-you?title=${encodeURIComponent(song.title)}&artist=${encodeURIComponent(song.artist)}`).then((res) => res.json()).catch(() => null);
      if (contextRequest.current !== requestId) return;
      videoId = video?.videoId ?? null;
    }
    if (contextRequest.current !== requestId) return;
    setSelected((current) => current && current.id === song.id ? { ...current, videoId } : current);
    setVideoLoading(false);
    onContext(null, { title: song.title, artist: song.artist, videoId, cues: [], rank: song.rank });
    const res = await fetch(`/api/song-context?title=${encodeURIComponent(song.title)}&artist=${encodeURIComponent(song.artist)}`);
    const data = await res.json();
    if (contextRequest.current !== requestId) return;
    if (data.songSummary) {
      setContext(data);
      onContext(data, { title: song.title, artist: song.artist, videoId, cues: [], rank: song.rank });
    }
    if (data?.hometownLat != null && data?.hometownLng != null) {
      setMapTarget({ lat: data.hometownLat, lng: data.hometownLng });
    }
  }

  function addLifeSong(song: LifeSong) {
    setLifeSongs((current) => {
      if (current.some((entry) => entry.id === song.id) || current.length >= 10) return current;
      return [...current, song];
    });
  }

  function lifeFromSelected(): LifeSong | null {
    if (!selected) return null;
    const birth = findBirthplace(selected.artist);
    return {
      id: selected.id,
      title: selected.title,
      artist: selected.artist,
      year: selected.year || null,
      place: birth?.birthplace ?? "",
      note: "",
      lat: birth?.lat ?? null,
      lng: birth?.lng ?? null,
      youtubeId: selected.videoId,
    };
  }

  async function playAtlas(pin: AtlasPin) {
    contextRequest.current += 1;
    const song: MadeYouSong = {
      id: pin.id,
      year: pin.year,
      rank: pin.rank ?? 0,
      title: pin.title,
      artist: pin.artist,
      note: pin.place,
      youtubeUrl: pin.youtubeId ? `https://www.youtube.com/watch?v=${pin.youtubeId}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${pin.title} ${pin.artist}`)}`,
      videoId: pin.youtubeId,
    };
    setSelected(song);
    setContext(null);
    setMapTarget(Number.isFinite(pin.lat) && Number.isFinite(pin.lng) ? { lat: pin.lat, lng: pin.lng } : null);
    openSongView();
    setVideoLoading(!pin.youtubeId);
    manualScroll.current = false;
    void loadNotes(pin.title, pin.artist, pin.year || null);
    onAtlasFocus?.(pin);
    let videoId = pin.youtubeId;
    if (!videoId) {
      const video = await fetch(`/api/songs-that-made-you?title=${encodeURIComponent(pin.title)}&artist=${encodeURIComponent(pin.artist)}`).then((res) => res.json()).catch(() => null);
      videoId = video?.videoId ?? null;
    }
    setSelected((current) => current && current.id === pin.id ? { ...current, videoId } : current);
    setVideoLoading(false);
    onContext(null, { title: pin.title, artist: pin.artist, videoId, cues: [], rank: pin.rank });
  }

  useEffect(() => {
    if (!playAtlasId) return;
    const pin = visibleAtlasPins.find((entry) => entry.id === playAtlasId) || atlasPins.find((entry) => entry.id === playAtlasId);
    if (pin) void playAtlas(pin);
  }, [playAtlasId]);

  function pickPlacesSong(song: MediaItem) {
    const [titlePart, ...artistParts] = song.title.split(/\s+[—–-]\s+/);
    const title = titlePart?.trim() || song.title;
    const artist = artistParts.join(" — ").trim();
    setSelected({
      id: song.id,
      year: song.capture_year ?? 0,
      rank: 0,
      title,
      artist,
      note: song.excerpt || song.description || "",
      youtubeUrl: song.source_url || "",
      videoId: song.youtube_id ?? null,
    });
    setContext(null);
    setMapTarget(song.lat !== null && song.lon !== null ? { lat: song.lat, lng: song.lon } : null);
    openSongView();
    setVideoLoading(!song.youtube_id);
    manualScroll.current = false;
    void loadNotes(title, artist, song.capture_year);
    onPickPlacesSong(song);
    if (song.youtube_id) onContext(null, { title, artist, videoId: song.youtube_id, cues: song.place_cues });
    if (!song.youtube_id) {
      void fetch(`/api/songs-that-made-you?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`)
        .then((res) => res.json())
        .then((video) => {
          const videoId = video?.videoId ?? null;
          setSelected((current) => current && current.id === song.id ? { ...current, videoId } : current);
          setVideoLoading(false);
          onContext(null, { title, artist, videoId, cues: song.place_cues });
        })
        .catch(() => setVideoLoading(false));
    }
  }

  function readSelection() {
    const selection = window.getSelection();
    const text = selection?.toString().trim() ?? "";
    if (!selection || selection.rangeCount === 0 || text.length < 2 || !notesRef.current?.contains(selection.anchorNode)) {
      setAskPill(null);
      return;
    }
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    setAskPill({ text, top: Math.max(8, rect.top - 10), left: rect.left + rect.width / 2 });
  }

  return (
    <section className={`listening-room ${phonePlayer && songViewOpen ? "song-view-open" : ""} ${tab === "places" || tab === "top10" ? "listening-atlas" : "listening-wide"} ${mapBrowse ? "map-browse" : ""}`} aria-label="The Listening Room">
      {mapBrowse && (
        <button type="button" className={tab === "places" || tab === "top10" ? "show-atlas-list" : "back-to-video"} onClick={closeMapBrowse}>
          {tab === "places" || tab === "top10" ? "Show List" : "← Back to Video & Info"}
        </button>
      )}
      {phonePlayer && songViewOpen && selected ? (
        <div className="song-phone-view">
          <header className="song-phone-head">
            <button type="button" onClick={closeSongView}>← Go Back</button>
            <div className="song-phone-toggle" role="group" aria-label="Video or map">
              <button type="button" className={songZone === "video" ? "on" : ""} aria-pressed={songZone === "video"} onClick={() => setSongZone("video")}>Video</button>
              <button type="button" className={songZone === "map" ? "on" : ""} aria-pressed={songZone === "map"} onClick={() => setSongZone("map")}>Map</button>
            </div>
            <a
              className="song-phone-youtube"
              href={selected.videoId ? `https://www.youtube.com/watch?v=${selected.videoId}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`}
              target="_blank"
              rel="noreferrer"
            >Open in YouTube</a>
          </header>
          <div className={`song-phone-stage ${songZone === "map" ? "is-map" : ""}`}>
            <div className={`song-phone-video ${songZone === "map" ? "is-playing-hidden" : ""}`}>
              {videoLoading && <p className="song-phone-status">Loading YouTube video…</p>}
              {!videoLoading && selected.videoId && player}
              {!videoLoading && !selected.videoId && (
                <div className="song-phone-fallback">
                  <p>No embeddable YouTube video was found for this song.</p>
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >Open in YouTube</a>
                </div>
              )}
            </div>
          </div>
          <div className="song-phone-notes">
            <h3>{selected.rank ? <span className="song-rank">#{selected.rank}</span> : null}{selected.title}</h3>
            <p className="help">{selected.artist}{selected.year ? ` · ${selected.year}` : ""}</p>
            <div className="song-phone-actions">
              <a href={`https://genius.com/search?q=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`} target="_blank" rel="noreferrer">Read Full Lyrics (Genius)</a>
              {tab !== "top10" && (
                <button type="button" onClick={() => {
                  const entry = lifeFromSelected();
                  if (entry) addLifeSong(entry);
                }}>+ My Top 10</button>
              )}
            </div>
            {notesLoading && <p className="help">Loading song and artist notes…</p>}
            {selected && !notesLoading && (
              <>
                <section className="song-note-block">
                  <h3>About the Song</h3>
                  {notes?.song?.url ? <p className="help"><a href={notes.song.url} target="_blank" rel="noreferrer">Grokipedia</a></p> : null}
                  {notes?.song?.paragraphs.length
                    ? notes.song.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Grokipedia entry found. <a href={notes?.songSearchUrl || grokipediaSearch(`${selected.title} ${selected.artist}`)} target="_blank" rel="noreferrer">Search Grokipedia</a></p>}
                  {notes?.song?.url ? <p className="help">Excerpt from <a href={notes.song.url} target="_blank" rel="noreferrer">Grokipedia</a>.</p> : null}
                </section>
                <section className="song-note-block">
                  <h3>About the Artist</h3>
                  {notes?.artistBio?.url ? <p className="help"><a href={notes.artistBio.url} target="_blank" rel="noreferrer">Grokipedia</a></p> : null}
                  {notes?.artistBio?.paragraphs.length
                    ? notes.artistBio.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Grokipedia entry found. <a href={notes?.artistSearchUrl || grokipediaSearch(selected.artist || selected.title)} target="_blank" rel="noreferrer">Search Grokipedia</a></p>}
                  {notes?.artistBio?.url ? <p className="help">Excerpt from <a href={notes.artistBio.url} target="_blank" rel="noreferrer">Grokipedia</a>.</p> : null}
                </section>
              </>
            )}
          </div>
        </div>
      ) : (
      <>
      <div className="listening-topbar">
      <div className="listening-head">
        <button type="button" className="home-map" onClick={onHome}>Back to Map</button>
        <div className="listening-head-title">
          <p>
            <a href={madeYouHref} target="_blank" rel="noopener noreferrer">Songs That Made You</a>
            {" · 1928–1996"}
          </p>
          <h2>The Listening Room</h2>
          {onMadeYouMode && (
            <div className="made-you-switch" role="group" aria-label="Listening Room, Reading Room, or Viewing Room">
              <button type="button" className={madeYouMode === "songs" ? "on" : ""} onClick={() => onMadeYouMode("songs")}>The Listening Room</button>
              <button type="button" className={madeYouMode === "books" ? "on" : ""} onClick={() => onMadeYouMode("books")}>The Reading Room</button>
              <button type="button" className={madeYouMode === "movies" ? "on" : ""} onClick={() => onMadeYouMode("movies")}>The Viewing Room</button>
            </div>
          )}
        </div>
        <div className="listening-head-actions">
          {!phonePlayer && (
            <button type="button" className="view-full-map" onClick={openMapBrowse}>View Full Map</button>
          )}
          <label className="birth-year-hero">
            <span>Birth Year</span>
            <input
              type="number"
              min={1928}
              max={1996}
              value={birthYear}
              aria-label="Birth Year"
              onChange={(event) => {
                const year = Math.min(1996, Math.max(1928, Number(event.target.value) || 1928));
                onBirthYear(year);
                setTab(generationFor(year));
              }}
            />
          </label>
        </div>
      </div>
      <div className="listening-picker">
        <div className="listening-picker-controls">
      <div className="listening-tabs">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={tab === entry.id ? "on" : ""}
            onClick={() => {
              setTab(entry.id);
              if (entry.year) onBirthYear(entry.year);
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>
      {tab === "places" && (
        <div className="atlas-panel">
          <div className="atlas-panel-head">
            <strong>{atlasMode === "birthplaces" ? "Artist Birthplaces" : atlasMode === "both" ? "Places & Birthplaces" : "Places in Songs"}</strong>
            <button type="button" className="atlas-map-toggle" onClick={mapBrowse ? closeMapBrowse : openMapBrowse}>
              {mapBrowse ? "Show List" : "Full-Screen Map"}
            </button>
          </div>
          <div className="chip-row">
            <button type="button" className={`chip ${atlasMode === "places" ? "on" : ""}`} onClick={() => setAtlasMode("places")}>Places in Songs ({PLACE_SONGS.length})</button>
            <button type="button" className={`chip ${atlasMode === "birthplaces" ? "on" : ""}`} onClick={() => setAtlasMode("birthplaces")}>Artist Birthplaces ({ARTIST_BIRTHPLACES.length})</button>
            <button type="button" className={`chip ${atlasMode === "both" ? "on" : ""}`} onClick={() => setAtlasMode("both")}>Both ({PLACE_SONGS.length + ARTIST_BIRTHPLACES.length})</button>
          </div>
          {(atlasMode === "places" || atlasMode === "both") && (
            <div className="chip-row">
              {["All", ...PLACE_REGIONS].map((entry) => (
                <button key={entry} type="button" className={`chip ${region === entry ? "on" : ""}`} onClick={() => setRegion(entry)}>{entry}</button>
              ))}
            </div>
          )}
          {(atlasMode === "birthplaces" || atlasMode === "both") && (
            <div className="chip-row">
              {["All", ...ARTIST_GENRES].map((entry) => (
                <button key={entry} type="button" className={`chip ${genre === entry ? "on" : ""}`} onClick={() => setGenre(entry)}>{entry}</button>
              ))}
            </div>
          )}
          <div className="atlas-buffer">
            <button type="button" className={bufferOn ? "primary" : ""} onClick={() => setBufferOn((value) => !value)}>{bufferOn ? "Click Map to Set Buffer" : "Pick Location + Mile Buffer"}</button>
            {[25, 50, 100, 250, 500].map((miles) => (
              <button key={miles} type="button" className={`chip ${bufferMiles === miles ? "on" : ""}`} onClick={() => setBufferMiles(miles)}>{miles} mi</button>
            ))}
            <button type="button" onClick={() => { setBufferOn(false); onBufferClear?.(); }}>Clear</button>
          </div>
          {bufferCenter && <p className="help">{atlasPins.length} inside {bufferMiles} mi, nearest first</p>}
        </div>
      )}
      {tab === "top10" && (
        <div className="atlas-panel">
          <p className="help">{lifeSongs.length} of 10 songs saved on this device.</p>
          <div className="top10-form">
            <input placeholder="Title" value={customSong.title} onChange={(event) => setCustomSong((current) => ({ ...current, title: event.target.value }))} />
            <input placeholder="Artist" value={customSong.artist} onChange={(event) => setCustomSong((current) => ({ ...current, artist: event.target.value }))} />
            <input placeholder="Year" value={customSong.year} onChange={(event) => setCustomSong((current) => ({ ...current, year: event.target.value }))} />
            <input placeholder="Place or city" value={customSong.place} onChange={(event) => setCustomSong((current) => ({ ...current, place: event.target.value }))} />
            <input placeholder="Memory note" value={customSong.note} onChange={(event) => setCustomSong((current) => ({ ...current, note: event.target.value }))} />
            <button type="button" className="primary" onClick={() => {
              void (async () => {
                if (!customSong.title.trim() || !customSong.artist.trim() || lifeSongs.length >= 10) return;
                const birth = findBirthplace(customSong.artist);
                const place = customSong.place.trim() || birth?.birthplace || "";
                let lat = birth?.lat ?? null;
                let lng = birth?.lng ?? null;
                if ((lat === null || lng === null) && place) {
                  const found = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`).then((res) => res.json()).catch(() => null);
                  const row = Array.isArray(found) ? found[0] : null;
                  if (row) {
                    lat = Number(row.lat);
                    lng = Number(row.lon);
                  }
                }
                addLifeSong({
                  id: `custom-${Date.now()}`,
                  title: customSong.title.trim(),
                  artist: customSong.artist.trim(),
                  year: Number(customSong.year) || null,
                  place,
                  note: customSong.note.trim(),
                  lat: Number.isFinite(lat) ? lat : null,
                  lng: Number.isFinite(lng) ? lng : null,
                  youtubeId: null,
                });
                setCustomSong({ title: "", artist: "", year: "", place: "", note: "" });
              })();
            }}>Add custom song</button>
          </div>
          <div className="row">
            <button type="button" onClick={async () => {
              const summary = lifeSongs.map((song, index) => `${index + 1}. ${song.title} — ${song.artist}${song.year ? ` (${song.year})` : ""}`).join("\n");
              const link = `${window.location.origin}${window.location.pathname}?top10=${encodeURIComponent(JSON.stringify(lifeSongs))}`;
              await navigator.clipboard.writeText(`${summary}\n${link}`);
              setShareNote("Copied your Top 10 and share link.");
            }}>Copy Shareable Link</button>
            <button type="button" onClick={() => {
              const summary = lifeSongs.map((song, index) => `${index + 1}. ${song.title} — ${song.artist}`).join(" · ");
              window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`My Top 10 Songs of My Life: ${summary}`)}`, "_blank", "noopener,noreferrer");
            }}>Share to X</button>
          </div>
          {shareNote && <p className="help">{shareNote}</p>}
        </div>
      )}
        </div>
        <div className="listening-picker-list">
          {tab === "places" ? (
            <ul className="listening-playlist atlas-list atlas-cards">
              {visibleAtlasPins.map((pin) => {
                const flag = flagBackground(pin.country);
                const color = genreColor(pin.genre);
                return (
                <li key={pin.id}>
                  <button
                    type="button"
                    className={`atlas-card ${selected?.id === pin.id ? "active" : ""}`}
                    onClick={() => void playAtlas(pin)}
                    style={{ ["--genre" as string]: color, ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                  >
                    <span className="genre-badge">{pin.genre || "Other"}</span>
                    <span className="atlas-card-copy">
                      <strong>{pin.kind === "birthplace" ? pin.artist : pin.title}</strong>
                      <span>{pin.kind === "birthplace" ? `${pin.place} · ${pin.year}` : `${pin.artist} · ${pin.place}`}{pin.distanceMi !== undefined ? ` · ${pin.distanceMi.toFixed(1)} mi` : ""}</span>
                    </span>
                  </button>
                </li>
                );
              })}
            </ul>
          ) : tab === "top10" ? (
            <ul className="listening-playlist atlas-list">
              {lifeSongs.map((song, index) => (
                <li key={song.id} className="top10-row">
                  <button type="button" onClick={() => void playAtlas({ id: song.id, kind: "top10", title: song.title, artist: song.artist, year: song.year ?? 0, place: song.place, lat: song.lat ?? 0, lng: song.lng ?? 0, youtubeId: song.youtubeId, rank: index + 1 })}>
                    <strong>#{index + 1} {song.title}</strong>
                    <span>{song.artist}{song.year ? ` · ${song.year}` : ""}{song.place ? ` · ${song.place}` : ""}</span>
                  </button>
                  <button type="button" onClick={() => setLifeSongs((current) => index === 0 ? current : current.map((entry, i) => i === index - 1 ? current[index] : i === index ? current[index - 1] : entry))}>Up</button>
                  <button type="button" onClick={() => setLifeSongs((current) => index === current.length - 1 ? current : current.map((entry, i) => i === index + 1 ? current[index] : i === index ? current[index + 1] : entry))}>Down</button>
                  <button type="button" onClick={() => setLifeSongs((current) => current.filter((entry) => entry.id !== song.id))}>Remove</button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="listening-playlist">
              {songs.map((song) => {
                const country = countryForArtist(song.artist) || enrichment[song.artist]?.country || null;
                const flag = flagBackground(country);
                const genreName = localGenreForArtist(song.artist) || enrichment[song.artist]?.musicGenre || genreForArtist(song.artist, findBirthplace(song.artist)?.genre, song.year);
                const color = genreColor(genreName);
                return (
                <li key={song.id}>
                  <button
                    type="button"
                    className={`song-card ${selected?.id === song.id ? "active" : ""}`}
                    onClick={() => void pickSong(song)}
                    style={{ ["--genre" as string]: color, ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                  >
                    <span className="song-rank">#{song.rank}</span>
                    <span className="song-card-copy">
                      <strong>{song.title}</strong>
                      <span className="song-card-meta">
                        <span className="genre-badge">{genreName}</span>
                        <span>{song.artist} · {song.year}</span>
                      </span>
                    </span>
                  </button>
                </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      {artistFilterId && (
        <div className="artist-filter-bar">
          <span className="chip on">{ARTIST_BIRTHPLACES.find((entry) => entry.id === artistFilterId)?.artist ?? "Artist"}</span>
          <button type="button" className="chip" onClick={() => onClearArtistFilter?.()}>Show All</button>
        </div>
      )}
      </div>
      <div className="listening-stage">
        <div className="listening-player-col">
          <div className="listening-player">{phonePlayer ? null : player}</div>
          {selected && (
            <div className="listening-player-actions">
              <a
                href={selected.videoId ? `https://www.youtube.com/watch?v=${selected.videoId}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`}
                target="_blank"
                rel="noreferrer"
              >Open in YouTube</a>
            </div>
          )}
        </div>
        <div className="listening-notes-col">
          <div className="listening-tools">
            <label><input type="checkbox" checked={autoScroll} onChange={(event) => setAutoScroll(event.target.checked)} /> Auto-Scroll Liner Notes</label>
            {selected && (
              <a href={`https://genius.com/search?q=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`} target="_blank" rel="noreferrer">Read Full Lyrics (Genius)</a>
            )}
            {selected && tab !== "top10" && (
              <button type="button" onClick={() => {
                const entry = lifeFromSelected();
                if (entry) addLifeSong(entry);
              }}>+ Add to My Top 10</button>
            )}
            {!phonePlayer && selected && (
              <button type="button" className="show-on-map" onClick={openMapBrowse}>Show on Map</button>
            )}
          </div>
          <p className="help">
            YouTube’s CC button shows official captions when the video provides them. Full lyrics are not stored here.
            {" "}
            <a href={madeYouHref} target="_blank" rel="noopener noreferrer">Songs That Made You</a>
          </p>
          <div
            className="listening-notes"
            ref={notesRef}
            onMouseUp={readSelection}
            onScroll={() => {
              manualScroll.current = true;
            }}
          >
            {notesLoading && <p className="help">Loading song and artist notes…</p>}
            {selected && !notesLoading && (
              <>
                <section className="song-note-block">
                  <h3>About the Song</h3>
                  <p className="help">{selected.title}{selected.year ? ` · ${selected.year}` : ""}{notes?.song?.url ? <> · <a href={notes.song.url} target="_blank" rel="noreferrer">Grokipedia</a></> : null}</p>
                  {notes?.song?.paragraphs.length
                    ? notes.song.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Grokipedia entry found. <a href={notes?.songSearchUrl || grokipediaSearch(`${selected.title} ${selected.artist}`)} target="_blank" rel="noreferrer">Search Grokipedia</a></p>}
                  {notes?.song?.url ? <p className="help">Excerpt from <a href={notes.song.url} target="_blank" rel="noreferrer">Grokipedia</a>. Text is used under the Grokipedia Community License; some articles are also CC BY-SA 4.0.</p> : null}
                </section>
                <section className="song-note-block">
                  <h3>About the Artist</h3>
                  <p className="help">{selected.artist || "Artist unknown"}{notes?.artistBio?.url ? <> · <a href={notes.artistBio.url} target="_blank" rel="noreferrer">Grokipedia</a></> : null}</p>
                  {notes?.artistBio?.paragraphs.length
                    ? notes.artistBio.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Grokipedia entry found. <a href={notes?.artistSearchUrl || grokipediaSearch(selected.artist || selected.title)} target="_blank" rel="noreferrer">Search Grokipedia</a></p>}
                  {notes?.artistBio?.url ? <p className="help">Excerpt from <a href={notes.artistBio.url} target="_blank" rel="noreferrer">Grokipedia</a>. Text is used under the Grokipedia Community License; some articles are also CC BY-SA 4.0.</p> : null}
                </section>
              </>
            )}
            {context?.hometown && <p className="help">{context.hometownKind === "birthplace" ? "Artist birthplace" : "Artist hometown"}: {context.hometown}</p>}
            {tab !== "places" && tab !== "top10" && yearData && (
              <details className="year-essay">
                <summary>Born in {birthYear} · year essay</summary>
                <p className="help">{yearData.theme} · {yearData.credit}{yearData.fallback ? " · sample fallback" : ""}</p>
                {yearData.story?.map((block) => (
                  <section key={`${block.heading}-${block.text.slice(0, 24)}`}>
                    <h3>{block.heading}</h3>
                    <p>{block.text}</p>
                  </section>
                ))}
                {selected?.note && <p>{selected.note}</p>}
              </details>
            )}
            {!selected && <p className="help">Pick a song to open its liner notes, hometown pin, and place references.</p>}
          </div>
        </div>
      </div>
      </>
      )}
      {askPill && (
        <button
          type="button"
          className="ask-grok-pill"
          style={{ top: askPill.top, left: askPill.left }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            const question = `Tell me about "${askPill.text}" in the context of ${selected?.title ?? "this song"} by ${selected?.artist ?? "the artist"}`;
            window.open(`https://grok.com/?q=${encodeURIComponent(question)}`, "_blank", "noopener,noreferrer");
            setAskPill(null);
          }}
        >
          <GrokMark />
          Ask Grok
        </button>
      )}
    </section>
  );
});

export function ArtistBirthplacePopup({
  artistId,
  fallback,
  archiveSongs,
  onClose,
  onPlay,
}: {
  artistId: string;
  fallback: AtlasPin | null;
  archiveSongs: MediaItem[];
  onClose: () => void;
  onPlay: (id: string) => void;
}) {
  const [ready, setReady] = useState(ARTIST_BIRTHPLACES.length > 0);
  useEffect(() => {
    let cancelled = false;
    loadMusicAtlas().then(() => {
      if (!cancelled) setReady(true);
    }).catch(() => {
      if (!cancelled) setReady(false);
    });
    return () => { cancelled = true; };
  }, []);
  const placeSong = PLACE_SONGS.find((entry) => entry.id === artistId);
  const artist = ARTIST_BIRTHPLACES.find((entry) => entry.id === artistId) || (placeSong ? findBirthplace(placeSong.artist) : null) || (fallback ? findBirthplace(fallback.artist) : null);
  if (!ready && !artist && !fallback && !placeSong) return null;
  const name = artist?.artist ?? placeSong?.artist ?? fallback?.artist ?? "Artist";
  const needle = name.toLowerCase().replace(/^the\s+/, "");
  const placeSongs = PLACE_SONGS.filter((song) => song.artist.toLowerCase().replace(/^the\s+/, "") === needle);
  const archive = archiveSongs.filter((song) => song.title.toLowerCase().includes(needle) || (song.excerpt || song.description || "").toLowerCase().includes(needle));
  const playId = placeSong?.id || artist?.youtubeId || placeSongs.find((song) => song.youtubeId)?.id || artist?.id || fallback?.id || null;
  const canPlay = Boolean(placeSong || artist?.youtubeId || artist?.signatureWork || placeSongs.length || archive.some((song) => song.youtube_id) || fallback);
  const heading = placeSong || fallback?.kind === "place" ? (placeSong?.title || fallback?.title || name) : name;
  return (
    <div className="artist-popup" role="dialog" aria-label={`${name} artist info`}>
      <header>
        <div className="artist-popup-identity">
          <ArtistPortrait artist={name} />
          <h2>{heading}</h2>
        </div>
        <button type="button" className="artist-popup-close" aria-label="Close" onClick={onClose}>×</button>
      </header>
      {(placeSong || fallback?.kind === "place") && <p className="help">{name}{placeSong?.year || fallback?.year ? ` · ${placeSong?.year || fallback?.year}` : ""}</p>}
      <p className="help">{placeSong?.placeName ?? (fallback?.kind === "place" ? fallback.place : artist?.birthplace ?? fallback?.place)}{artist?.country && !(artist.birthplace || "").includes(artist.country) && fallback?.kind !== "place" && !placeSong ? ` · ${artist.country}` : ""}</p>
      {(artist?.birthYear || artist?.genre || fallback?.genre) && fallback?.kind !== "place" && !placeSong && <p className="help">{[artist?.birthYear ? `Born ${artist.birthYear}` : "", artist?.genre || fallback?.genre].filter(Boolean).join(" · ")}</p>}
      {placeSong?.story && <p>{placeSong.story}</p>}
      {!placeSong && artist?.bio && <p>{artist.bio}</p>}
      {artist?.signatureWork && !placeSong && <p className="help">Signature work: {artist.signatureWork}</p>}
      {(placeSongs.length > 0 || archive.length > 0) && (
        <ul className="artist-popup-songs">
          {placeSongs.map((song) => <li key={song.id}>{song.title}{song.year ? ` · ${song.year}` : ""} · {song.placeName}</li>)}
          {archive.map((song) => <li key={song.id}>{song.title}</li>)}
        </ul>
      )}
      {canPlay && playId && <button type="button" className="primary" onClick={() => onPlay(playId)}>Play</button>}
    </div>
  );
}

function monogram(artist: string) {
  const parts = artist.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "A") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

function ArtistPortrait({ artist }: { artist: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [credit, setCredit] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    setCredit(null);
    setFailed(false);
    fetch(`/api/artist-portrait?artist=${encodeURIComponent(artist)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setUrl(typeof data?.url === "string" ? data.url : null);
        setCredit(typeof data?.credit === "string" ? data.credit : null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [artist]);
  return (
    <span className="artist-portrait-wrap">
      <span className="artist-portrait" title={credit || undefined}>
        {monogram(artist)}
        {url && !failed ? <img src={url} alt={credit || ""} onError={() => setFailed(true)} /> : null}
      </span>
      {url && !failed && credit ? <span className="artist-portrait-credit">{credit}</span> : null}
    </span>
  );
}
