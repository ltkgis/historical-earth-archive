"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { flagBackground } from "@/lib/country-flags";
import { grokipediaPage, grokipediaSearch } from "@/lib/grokipedia";
import { LITERARY_GENRE_COLORS, literaryGenreColor, literaryGenreShort, type LiteraryGenre } from "@/lib/literary-genres";
import { AUTHOR_BIRTHPLACES, PLACES_IN_BOOKS, isPublicDomainBook, publicDomainShelf, topTenBooks, type MadeYouBook } from "@/lib/books-that-made-you";
import type { AtlasPin } from "@/lib/music-atlas";

type BookTab = "top" | "places" | "authors" | "gutenberg";

function BookCover({ title, author }: { title: string; author: string }) {
  const [cover, setCover] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setCover(null);
    setFailed(false);
    void fetch(`/api/book-cover?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setCover(typeof data.coverUrl === "string" ? data.coverUrl : null);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [title, author]);
  return (
    <div className="book-cover" aria-hidden="true">
      {cover && !failed ? <img src={cover} alt="" onError={() => setFailed(true)} /> : <span>{title.slice(0, 1)}</span>}
    </div>
  );
}

function openLibraryUrl(title: string, author: string) {
  return `https://openlibrary.org/search?q=${encodeURIComponent(`${title} ${author}`)}`;
}

export const ReadingRoom = memo(function ReadingRoom({
  birthYear,
  onBirthYear,
  onHome,
  onMadeYouMode,
  onAtlasMap,
  onMapBrowse,
}: {
  birthYear: number;
  onBirthYear: (year: number) => void;
  onHome: () => void;
  onMadeYouMode: (mode: "songs" | "books" | "movies") => void;
  onAtlasMap?: (state: { pins: AtlasPin[]; buffer: null; pickMode: boolean }) => void;
  onMapBrowse?: (state: { open: boolean; target: { lat: number; lng: number } | null }) => void;
}) {
  const books = useMemo(() => topTenBooks(birthYear), [birthYear]);
  const [tab, setTab] = useState<BookTab>("top");
  const [selected, setSelected] = useState<MadeYouBook | null>(books[0] ?? null);
  const [mapBrowse, setMapBrowse] = useState(false);
  const [readerText, setReaderText] = useState("");
  const [readerOpen, setReaderOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<{ id: number; title: string; authors: string[] }[]>(() => publicDomainShelf());
  const [enrichment, setEnrichment] = useState<Record<string, { country: string | null; literaryGenre: string | null }>>({});

  useEffect(() => {
    setSelected(books[0] ?? null);
  }, [books]);

  useEffect(() => {
    const authors = [...new Set(books.map((book) => book.author))];
    let cancelled = false;
    for (const author of authors) {
      void fetch(`/api/grokipedia-enrich?kind=author&name=${encodeURIComponent(author)}`)
        .then((res) => res.json())
        .then((data) => {
          if (cancelled) return;
          setEnrichment((current) => ({ ...current, [author]: { country: data.country ?? null, literaryGenre: data.literaryGenre ?? null } }));
        })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [books]);

  const pins = useMemo((): AtlasPin[] => {
    if (tab === "authors") {
      return AUTHOR_BIRTHPLACES.map((author) => ({
        id: author.id,
        kind: "birthplace",
        title: author.signatureWork,
        artist: author.author,
        year: author.birthYear,
        place: author.birthplace,
        lat: author.lat,
        lng: author.lng,
        youtubeId: null,
        genre: author.genre,
        country: author.country,
      }));
    }
    if (tab === "places") {
      return PLACES_IN_BOOKS.map((place) => ({
        id: place.id,
        kind: "place",
        title: place.title,
        artist: place.author,
        year: place.year,
        place: place.place,
        lat: place.lat,
        lng: place.lng,
        youtubeId: null,
        genre: place.genre,
        country: place.country,
      }));
    }
    return books.map((book) => ({
      id: book.id,
      kind: "top10",
      title: book.title,
      artist: book.author,
      year: book.year,
      place: book.setting,
      lat: book.lat,
      lng: book.lng,
      youtubeId: null,
      rank: book.rank,
      genre: book.genre || (enrichment[book.author]?.literaryGenre as LiteraryGenre),
      country: book.country || enrichment[book.author]?.country || undefined,
    }));
  }, [tab, books, enrichment]);

  useEffect(() => {
    onAtlasMap?.({ pins, buffer: null, pickMode: false });
  }, [pins, onAtlasMap]);

  function openMap() {
    setMapBrowse(true);
    onMapBrowse?.({ open: true, target: selected ? { lat: selected.lat, lng: selected.lng } : null });
  }
  function closeMap() {
    setMapBrowse(false);
    onMapBrowse?.({ open: false, target: null });
  }

  async function openReader(id: number) {
    setReaderOpen(true);
    setReaderText("Loading the public-domain text…");
    const data = await fetch(`/api/gutenberg?id=${id}`).then((res) => res.json()).catch(() => null);
    setReaderText(data?.text || "The Gutenberg text could not be loaded.");
  }

  const atlas = tab === "places" || tab === "authors";

  return (
    <section className={`listening-room ${atlas ? "listening-atlas" : "listening-wide"} ${mapBrowse ? "map-browse" : ""}`} aria-label="The Reading Room">
      {mapBrowse && (
        <button type="button" className="show-atlas-list" onClick={closeMap}>← Back to Books</button>
      )}
      <div className="listening-topbar">
        <div className="listening-head">
          <button type="button" className="home-map" onClick={onHome}>Back to Map</button>
          <div className="listening-head-title">
            <p>Books That Made You · 1928–1996</p>
            <h2>The Reading Room</h2>
            <div className="made-you-switch" role="group" aria-label="Listening Room, Reading Room, or Viewing Room">
              <button type="button" onClick={() => onMadeYouMode("songs")}>The Listening Room</button>
              <button type="button" className="on" onClick={() => onMadeYouMode("books")}>The Reading Room</button>
              <button type="button" onClick={() => onMadeYouMode("movies")}>The Viewing Room</button>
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
              <button type="button" className={tab === "top" ? "on" : ""} onClick={() => setTab("top")}>Top 10 Books</button>
              <button type="button" className={tab === "places" ? "on" : ""} onClick={() => setTab("places")}>Places in Books</button>
              <button type="button" className={tab === "authors" ? "on" : ""} onClick={() => setTab("authors")}>Author Birthplaces</button>
              <button type="button" className={tab === "gutenberg" ? "on" : ""} onClick={() => { setTab("gutenberg"); setResults(publicDomainShelf()); }}>Project Gutenberg</button>
            </div>
            {atlas && (
              <div className="atlas-panel-head">
                <strong>{tab === "authors" ? "Author Birthplaces" : "Places in Books"}</strong>
                <button type="button" className="atlas-map-toggle" onClick={mapBrowse ? closeMap : openMap}>{mapBrowse ? "Show List" : "Full-Screen Map"}</button>
              </div>
            )}
            {tab === "gutenberg" && (
              <form className="gutenberg-search" onSubmit={(event) => {
                event.preventDefault();
                void fetch(`/api/gutenberg?search=${encodeURIComponent(search)}`).then((res) => res.json()).then((data) => setResults(data.results ?? []));
              }}>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search 75,000+ free Gutenberg books" aria-label="Search Project Gutenberg" />
                <button type="submit" className="gutenberg-search-button">Search</button>
              </form>
            )}
          </div>
          <div className="listening-picker-list">
            {tab === "top" && (
              <ul className="listening-playlist">
                {books.map((book) => {
                  const genre = book.genre || (enrichment[book.author]?.literaryGenre as LiteraryGenre);
                  const country = book.country || enrichment[book.author]?.country;
                  const flag = flagBackground(country);
                  return (
                    <li key={book.id}>
                      <button
                        type="button"
                        className={`song-card ${selected?.id === book.id ? "active" : ""}`}
                        onClick={() => setSelected(book)}
                        style={{ ["--genre" as string]: literaryGenreColor(genre), ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                      >
                        <span className="song-rank">#{book.rank}</span>
                        <span className="song-card-copy">
                          <strong>{book.title}</strong>
                          <span className="song-card-meta">
                            <span className="genre-badge">{literaryGenreShort(genre)}</span>
                            <span>{book.author} · {book.year}</span>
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
                        style={{ ["--genre" as string]: literaryGenreColor(pin.genre), ...(flag ? { ["--song-flag" as string]: `url("${flag}")` } : {}) }}
                        onClick={() => onMapBrowse?.({ open: mapBrowse, target: { lat: pin.lat, lng: pin.lng } })}
                      >
                        <span className="genre-badge">{literaryGenreShort(pin.genre)}</span>
                        <span className="atlas-card-copy">
                          <strong>{pin.kind === "birthplace" ? pin.artist : pin.title}</strong>
                          <span>{pin.kind === "birthplace" ? `${pin.place} · ${pin.year}` : `${pin.artist} · ${pin.place}`}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {tab === "gutenberg" && (
              <ul className="listening-playlist atlas-list atlas-cards gutenberg-shelf">
                {results.map((book) => (
                  <li key={book.id}>
                    <button type="button" className="atlas-card" onClick={() => void openReader(book.id)}>
                      <BookCover title={book.title} author={book.authors[0] || "Project Gutenberg"} />
                      <span className="atlas-card-copy">
                        <strong>{book.title}</strong>
                        <span>{book.authors.join(", ") || "Project Gutenberg"} · Free classic</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      {!atlas && tab !== "gutenberg" && selected && (
        <div className="listening-stage">
          <div className="listening-player-col">
            <div className="book-showcase" style={{ ["--genre" as string]: literaryGenreColor(selected.genre) }}>
              <BookCover title={selected.title} author={selected.author} />
              <p className="book-rank">#{selected.rank}</p>
              <h3>{selected.title}</h3>
              <p>{selected.author} · {selected.year}</p>
              <p className="help">{selected.setting}</p>
              <p>{selected.story}</p>
              {isPublicDomainBook(selected) && selected.gutenbergId ? (
                <button type="button" className="primary" onClick={() => void openReader(selected.gutenbergId!)}>Read Free (Project Gutenberg)</button>
              ) : (
                <a className="open-library-link" href={openLibraryUrl(selected.title, selected.author)} target="_blank" rel="noreferrer">Open Library Preview / Borrow</a>
              )}
            </div>
          </div>
          <div className="listening-notes-col">
            <div className="listening-tools">
              <a href={grokipediaPage(selected.title)} target="_blank" rel="noreferrer">Grokipedia</a>
              <a href={grokipediaSearch(`${selected.title} ${selected.author}`)} target="_blank" rel="noreferrer">Search Grokipedia</a>
              <button type="button" className="show-on-map" onClick={openMap}>Show on Map</button>
            </div>
            <div className="listening-notes">
              <section className="song-note-block">
                <h3>About the Book</h3>
                <p>{selected.story}</p>
                <p className="help">{selected.author} wrote this in {selected.year}. The setting is {selected.setting}.</p>
              </section>
              <section className="song-note-block">
                <h3>Setting</h3>
                <p>{selected.setting}</p>
              </section>
            </div>
          </div>
        </div>
      )}
      {readerOpen && (
        <div className="book-reader-modal" role="dialog" aria-label="Project Gutenberg reader">
          <header>
            <strong>Project Gutenberg</strong>
            <button type="button" onClick={() => setReaderOpen(false)}>Close</button>
          </header>
          <pre>{readerText}</pre>
        </div>
      )}
    </section>
  );
});

export { LITERARY_GENRE_COLORS };
