"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MediaItem } from "@/lib/types";
import type { MadeYouSong, MadeYouYear } from "@/lib/songs-that-made-you";
import type { SongContext } from "@/lib/song-context";
import type { SongNotes } from "@/lib/song-notes";
import { GrokMark } from "./BrandPills";

const TABS = [
  { id: "silent", label: "Silent 1928–45", year: 1935 },
  { id: "boomer", label: "Boomer 1946–64", year: 1955 },
  { id: "genx", label: "Gen X 1965–80", year: 1972 },
  { id: "millennial", label: "Millennial 1981–96", year: 1988 },
  { id: "places", label: "Places in Songs", year: 0 },
] as const;

function generationFor(year: number) {
  if (year <= 1945) return "silent";
  if (year <= 1964) return "boomer";
  if (year <= 1980) return "genx";
  return "millennial";
}

export function ListeningRoom({
  birthYear,
  onBirthYear,
  placesSongs,
  player,
  onHome,
  onPickPlacesSong,
  onContext,
}: {
  birthYear: number;
  onBirthYear: (year: number) => void;
  placesSongs: MediaItem[];
  player: ReactNode;
  onHome: () => void;
  onPickPlacesSong: (song: MediaItem) => void;
  onContext: (context: SongContext | null, song: { title: string; artist: string; videoId: string | null; cues: MediaItem["place_cues"] }) => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(generationFor(birthYear));
  const [yearData, setYearData] = useState<MadeYouYear | null>(null);
  const [selected, setSelected] = useState<MadeYouSong | null>(null);
  const [context, setContext] = useState<SongContext | null>(null);
  const [notes, setNotes] = useState<SongNotes | null>(null);
  const [notesLoading, setNotesLoading] = useState(false);
  const notesRequest = useRef(0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [askPill, setAskPill] = useState<{ text: string; top: number; left: number } | null>(null);
  const notesRef = useRef<HTMLDivElement | null>(null);
  const manualScroll = useRef(false);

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

  const songs = useMemo(() => yearData?.songs ?? [], [yearData]);
  const madeYouHref = tab === "places"
    ? "https://www.summitinnnm.com/songs-that-made-you.html"
    : `https://www.summitinnnm.com/songs-that-made-you/born-in-${birthYear}.html`;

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
    setSelected(song);
    setContext(null);
    manualScroll.current = false;
    void loadNotes(song.title, song.artist, song.year);
    let videoId = song.videoId;
    if (!videoId) {
      const video = await fetch(`/api/songs-that-made-you?title=${encodeURIComponent(song.title)}&artist=${encodeURIComponent(song.artist)}`).then((res) => res.json()).catch(() => null);
      videoId = video?.videoId ?? null;
    }
    onContext(null, { title: song.title, artist: song.artist, videoId, cues: [] });
    const res = await fetch(`/api/song-context?title=${encodeURIComponent(song.title)}&artist=${encodeURIComponent(song.artist)}`);
    const data = await res.json();
    if (data.songSummary) {
      setContext(data);
      onContext(data, { title: song.title, artist: song.artist, videoId, cues: [] });
    }
  }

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
    manualScroll.current = false;
    void loadNotes(title, artist, song.capture_year);
    onPickPlacesSong(song);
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
    <section className="listening-room" aria-label="Songs That Made You Listening Room">
      <div className="listening-head">
        <button type="button" className="home-map" onClick={onHome}>← Home Map</button>
        <div className="listening-head-title">
          <p>
            <a href={madeYouHref} target="_blank" rel="noopener noreferrer">Songs That Made You</a>
            {" · 1928–1996"}
          </p>
          <h2>Listening Room</h2>
        </div>
        <span className="listening-head-spacer" aria-hidden="true" />
      </div>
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
        <label>
          Birth year
          <input
            type="number"
            min={1928}
            max={1996}
            value={birthYear}
            onChange={(event) => {
              const year = Math.min(1996, Math.max(1928, Number(event.target.value) || 1928));
              onBirthYear(year);
              setTab(generationFor(year));
            }}
          />
        </label>
      </div>
      {tab === "places" ? (
        <ul className="listening-playlist">
          {placesSongs.map((song) => (
            <li key={song.id}>
              <button type="button" className={selected?.id === song.id ? "active" : ""} onClick={() => pickPlacesSong(song)}>
                <strong>{song.title}</strong>
                <span>{song.date_label || song.capture_year} · lyric-stop song</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="listening-playlist">
          {songs.map((song) => (
            <li key={song.id}>
              <button type="button" className={selected?.id === song.id ? "active" : ""} onClick={() => void pickSong(song)}>
                <strong>{song.title}</strong>
                <span>{song.artist} · {song.year} · #{song.rank}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="listening-stage">
        <div className="listening-player-col">
          <div className="listening-player">{player}</div>
        </div>
        <div className="listening-notes-col">
          <div className="listening-tools">
            <label><input type="checkbox" checked={autoScroll} onChange={(event) => setAutoScroll(event.target.checked)} /> Auto-Scroll Liner Notes</label>
            {selected && (
              <a href={`https://genius.com/search?q=${encodeURIComponent(`${selected.title} ${selected.artist}`)}`} target="_blank" rel="noreferrer">Read Full Lyrics (Genius)</a>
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
                  <p className="help">{selected.title}{selected.year ? ` · ${selected.year}` : ""}{notes?.song?.url ? <> · <a href={notes.song.url} target="_blank" rel="noreferrer">Wikipedia</a></> : null}</p>
                  {notes?.song?.paragraphs.length
                    ? notes.song.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Wikipedia song history was found for this title.</p>}
                </section>
                <section className="song-note-block">
                  <h3>About the Artist</h3>
                  <p className="help">{selected.artist || "Artist unknown"}{notes?.artistBio?.url ? <> · <a href={notes.artistBio.url} target="_blank" rel="noreferrer">Wikipedia</a></> : null}</p>
                  {notes?.artistBio?.paragraphs.length
                    ? notes.artistBio.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
                    : <p>No Wikipedia artist biography was found.</p>}
                </section>
              </>
            )}
            {context?.hometown && <p className="help">{context.hometownKind === "birthplace" ? "Artist birthplace" : "Artist hometown"}: {context.hometown}</p>}
            {tab !== "places" && yearData && (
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
}
