"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { flagBackground } from "@/lib/country-flags";
import { grokipediaPage, grokipediaSearch } from "@/lib/grokipedia";
import { FILM_GENRE_COLORS, filmGenreColor, type FilmGenre } from "@/lib/film-genres";
import { DIRECTOR_BIRTHPLACES, FILMING_LOCATIONS, topTenMovies, type MadeYouMovie } from "@/lib/movies-that-made-you";
import type { AtlasPin } from "@/lib/music-atlas";

type MovieTab = "top" | "places" | "directors";
type MadeYouMode = "songs" | "books" | "movies";

function monogram(name: string) {
  const parts = name.replace(/^the\s+/i, "").split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "D") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

function DirectorPortrait({ director }: { director: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [credit, setCredit] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setUrl(null);
    setCredit(null);
    setFailed(false);
    fetch(`/api/artist-portrait?artist=${encodeURIComponent(director)}`)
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
  }, [director]);
  return (
    <span className="artist-portrait" title={credit || undefined}>
      {monogram(director)}
      {url && !failed ? <img src={url} alt={credit || ""} onError={() => setFailed(true)} /> : null}
    </span>
  );
}

export const ViewingRoom = memo(function ViewingRoom({
  birthYear,
  onBirthYear,
  onHome,
  onMadeYouMode,
  onAtlasMap,
  onMapBrowse,
  onPhoneMovieView,
  phone = false,
}: {
  birthYear: number;
  onBirthYear: (year: number) => void;
  onHome: () => void;
  onMadeYouMode: (mode: MadeYouMode) => void;
  onAtlasMap?: (state: { pins: AtlasPin[]; buffer: null; pickMode: boolean }) => void;
  onMapBrowse?: (state: { open: boolean; target: { lat: number; lng: number } | null }) => void;
  onPhoneMovieView?: (state: { open: boolean; zone: "video" | "map" }) => void;
  phone?: boolean;
}) {
  const movies = useMemo(() => topTenMovies(birthYear), [birthYear]);
  const [tab, setTab] = useState<MovieTab>("top");
  const [selected, setSelected] = useState<MadeYouMovie | null>(movies[0] ?? null);
  const [mapBrowse, setMapBrowse] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [zone, setZone] = useState<"video" | "map">("video");
  const [enrichment, setEnrichment] = useState<Record<string, { country: string | null }>>({});

  useEffect(() => {
    setSelected(movies[0] ?? null);
    setPhoneOpen(false);
  }, [movies]);

  useEffect(() => {
    const directors = [...new Set(movies.map((movie) => movie.director))];
    let cancelled = false;
    for (const director of directors) {
      void fetch(`/api/grokipedia-enrich?kind=director&name=${encodeURIComponent(director)}`)
        .then((res) => res.json())
        .then((data) => {
          if (cancelled) return;
          setEnrichment((current) => ({ ...current, [director]: { country: data.country ?? null } }));
        })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [movies]);

  useEffect(() => {
    if (!selected) {
      setVideoId(null);
      return;
    }
    let cancelled = false;
    setVideoLoading(true);
    void fetch(`/api/movie-trailer?title=${encodeURIComponent(selected.title)}&year=${selected.year}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setVideoId(typeof data.videoId === "string" ? data.videoId : null);
      })
      .catch(() => {
        if (!cancelled) setVideoId(null);
      })
      .finally(() => {
        if (!cancelled) setVideoLoading(false);
      });
    return () => { cancelled = true; };
  }, [selected]);

  useEffect(() => {
    onPhoneMovieView?.({ open: Boolean(phone && phoneOpen && selected), zone });
  }, [phone, phoneOpen, selected, zone, onPhoneMovieView]);

  const pins = useMemo((): AtlasPin[] => {
    if (tab === "directors") {
      return DIRECTOR_BIRTHPLACES.map((director) => ({
        id: director.id,
        kind: "birthplace",
        title: director.signatureFilm,
        artist: director.director,
        year: 0,
        place: director.birthplace,
        lat: director.lat,
        lng: director.lng,
        youtubeId: null,
        genre: director.genre,
        country: director.country,
      }));
    }
    if (tab === "places") {
      return FILMING_LOCATIONS.map((place) => ({
        id: place.id,
        kind: "place",
        title: place.title,
        artist: place.director,
        year: place.year,
        place: place.place,
        lat: place.lat,
        lng: place.lng,
        youtubeId: null,
        genre: place.genre,
        country: place.country,
      }));
    }
    return movies.map((movie) => ({
      id: movie.id,
      kind: "top10",
      title: movie.title,
      artist: movie.director,
      year: movie.year,
      place: movie.location,
      lat: movie.lat,
      lng: movie.lng,
      youtubeId: videoId,
      rank: movie.rank,
      genre: movie.genre,
      country: movie.country || enrichment[movie.director]?.country || undefined,
    }));
  }, [tab, movies, enrichment, videoId]);

  useEffect(() => {
    onAtlasMap?.({ pins, buffer: null, pickMode: false });
  }, [pins, onAtlasMap]);

  function openMap() {
    setMapBrowse(true);
    setZone("map");
    onMapBrowse?.({ open: true, target: null });
  }
  function closeMap() {
    setMapBrowse(false);
    setZone("video");
    onMapBrowse?.({ open: false, target: null });
  }

  function pickMovie(movie: MadeYouMovie) {
    setSelected(movie);
    if (phone) {
      setPhoneOpen(true);
      setZone("video");
    }
  }

  const atlas = tab === "places" || tab === "directors";
  const trailer = videoId ? (
    <iframe
      className="movie-trailer"
      title={`${selected?.title ?? "Movie"} trailer`}
      src={`https://www.youtube.com/embed/${videoId}`}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  ) : (
    <p className="help">{videoLoading ? "Loading the trailer…" : "No embeddable trailer was found for this film."}</p>
  );

  return (
    <section className={`listening-room ${phone && phoneOpen ? "song-view-open" : ""} ${atlas ? "listening-atlas" : "listening-wide"} ${mapBrowse ? "map-browse" : ""}`} aria-label="The Viewing Room">
      {mapBrowse && (
        <button type="button" className={atlas ? "show-atlas-list" : "back-to-video"} onClick={closeMap}>
          {atlas ? "Show List" : "← Back to Viewing Room"}
        </button>
      )}
      {phone && phoneOpen && selected ? (
        <div className="song-phone-view">
          <header className="song-phone-head">
            <button type="button" onClick={() => { setPhoneOpen(false); setZone("video"); onMapBrowse?.({ open: false, target: null }); }}>← Go Back</button>
            <div className="song-phone-toggle" role="group" aria-label="Video or map">
              <button type="button" className={zone === "video" ? "on" : ""} aria-pressed={zone === "video"} onClick={() => { setZone("video"); onMapBrowse?.({ open: false, target: null }); }}>Video</button>
              <button type="button" className={zone === "map" ? "on" : ""} aria-pressed={zone === "map"} onClick={() => { setZone("map"); onMapBrowse?.({ open: true, target: { lat: selected.lat, lng: selected.lng } }); }}>Map</button>
            </div>
          </header>
          <div className={`song-phone-stage ${zone === "map" ? "is-map" : ""}`}>
            <div className={`song-phone-video ${zone === "map" ? "is-playing-hidden" : ""}`}>{trailer}</div>
          </div>
          <div className="song-phone-notes">
            <h3><span className="song-rank">#{selected.rank}</span>{selected.title}</h3>
            <p className="help">{selected.director} · {selected.year}</p>
            <p>{selected.story}</p>
            <p className="help">{selected.filming}</p>
            <a href={grokipediaPage(selected.title)} target="_blank" rel="noreferrer">Grokipedia</a>
          </div>
        </div>
      ) : (
        <>
          <div className="listening-topbar">
            <div className="listening-head">
              <button type="button" className="home-map" onClick={onHome}>Back to Map</button>
              <div className="listening-head-title">
                <p>Movies That Made You · 1928–1996</p>
                <h2>The Viewing Room</h2>
                <div className="made-you-switch" role="group" aria-label="Listening Room, Reading Room, or Viewing Room">
                  <button type="button" onClick={() => onMadeYouMode("songs")}>The Listening Room</button>
                  <button type="button" onClick={() => onMadeYouMode("books")}>The Reading Room</button>
                  <button type="button" className="on" onClick={() => onMadeYouMode("movies")}>The Viewing Room</button>
                </div>
              </div>
              <div className="listening-head-actions">
                <button type="button" className="view-full-map" onClick={mapBrowse ? closeMap : openMap}>{mapBrowse ? "Show List" : "View Full Map"}</button>
                <label className="birth-year-hero">
                  <span>Birth Year</span>
                  <input
                    type="number"
                    min={1928}
                    max={1996}
                    value={birthYear}
                    aria-label="Birth Year"
                    onChange={(event) => onBirthYear(Math.min(1996, Math.max(1928, Number(event.target.value) || 1928)))}
                  />
                </label>
              </div>
            </div>
            <div className="listening-picker">
              <div className="listening-picker-controls">
                <div className="listening-tabs">
                  <button type="button" className={tab === "top" ? "on" : ""} onClick={() => setTab("top")}>Top 10 Movies</button>
                  <button type="button" className={tab === "places" ? "on" : ""} onClick={() => setTab("places")}>Filming Locations</button>
                  <button type="button" className={tab === "directors" ? "on" : ""} onClick={() => setTab("directors")}>Director Birthplaces</button>
                </div>
                {atlas && (
                  <div className="atlas-panel-head">
                    <strong>{tab === "directors" ? "Director Birthplaces" : "Filming Locations"}</strong>
                    <button type="button" className="atlas-map-toggle" onClick={mapBrowse ? closeMap : openMap}>{mapBrowse ? "Show List" : "Full-Screen Map"}</button>
                  </div>
                )}
              </div>
              <div className="listening-picker-list">
                {tab === "top" && (
                  <ul className="listening-playlist">
                    {movies.map((movie) => {
                      const country = movie.country || enrichment[movie.director]?.country;
                      const flag = flagBackground(country);
                      return (
                        <li key={movie.id}>
                          <button
                            type="button"
                            className={`song-card ${selected?.id === movie.id ? "active" : ""}`}
                            onClick={() => pickMovie(movie)}
                            style={{ ["--genre" as string]: filmGenreColor(movie.genre), ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                          >
                            <span className="song-rank">#{movie.rank}</span>
                            <span className="song-card-copy">
                              <strong>{movie.title}</strong>
                              <span className="song-card-meta">
                                <span className="genre-badge">{movie.genre}</span>
                                <span>{movie.director} · {movie.year}</span>
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {atlas && (
                  <ul className="listening-playlist atlas-list atlas-cards">
                    {pins.map((pin) => {
                      const flag = flagBackground(pin.country);
                      return (
                        <li key={pin.id}>
                          <button
                            type="button"
                            className="atlas-card"
                            style={{ ["--genre" as string]: filmGenreColor(pin.genre), ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                            onClick={() => onMapBrowse?.({ open: mapBrowse, target: { lat: pin.lat, lng: pin.lng } })}
                          >
                            {pin.kind === "birthplace" ? <DirectorPortrait director={pin.artist} /> : <span className="genre-badge">{pin.genre}</span>}
                            <span className="atlas-card-copy">
                              <strong>{pin.kind === "birthplace" ? pin.artist : pin.title}</strong>
                              <span>{pin.kind === "birthplace" ? `${pin.place} · ${pin.title}` : `${pin.artist} · ${pin.place}`}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
          {!atlas && selected && (
            <div className="listening-stage">
              <div className="listening-player-col">
                <div className="movie-player">{trailer}</div>
              </div>
              <div className="listening-notes-col">
                <div className="listening-tools">
                  <a href={grokipediaPage(selected.title)} target="_blank" rel="noreferrer">Grokipedia</a>
                  <a href={grokipediaSearch(`${selected.title} ${selected.director}`)} target="_blank" rel="noreferrer">Search Grokipedia</a>
                  <button type="button" className="show-on-map" onClick={openMap}>Show on Map</button>
                </div>
                <div className="listening-notes">
                  <section className="song-note-block">
                    <h3>About the Movie</h3>
                    <p>{selected.story}</p>
                    <p className="help">{selected.director} · {selected.year} · {selected.genre}</p>
                  </section>
                  <section className="song-note-block">
                    <h3>Filming Location</h3>
                    <p>{selected.location}</p>
                    <p>{selected.filming}</p>
                  </section>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
});

export { FILM_GENRE_COLORS };
export type { FilmGenre };
