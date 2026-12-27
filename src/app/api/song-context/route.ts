import { loadSongContext } from "@/lib/song-context";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "song-context", 16, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const title = (params.get("title") ?? "").trim();
  const artist = (params.get("artist") ?? "").trim();
  if (title.length < 1 || artist.length < 1) {
    return Response.json({ error: "Add a song title and artist." }, { status: 400 });
  }
  const data = await loadSongContext(title.slice(0, 160), artist.slice(0, 160));
  return Response.json(data);
}
