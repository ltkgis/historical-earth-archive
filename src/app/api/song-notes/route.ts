import { loadSongNotes } from "@/lib/song-notes";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "song-notes", 30, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const title = (params.get("title") ?? "").trim().slice(0, 160);
  const artist = (params.get("artist") ?? "").trim().slice(0, 160);
  const yearRaw = Number(params.get("year"));
  const year = Number.isInteger(yearRaw) && yearRaw >= 1900 && yearRaw <= 2026 ? yearRaw : null;
  if (title.length < 1) {
    return Response.json({ error: "Add a song title." }, { status: 400 });
  }
  const data = await loadSongNotes(title, artist, year);
  return Response.json(data);
}
