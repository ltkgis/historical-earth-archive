import { loadMadeYouYear, resolveSongVideo } from "@/lib/songs-that-made-you";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "songs-year", 20, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const title = params.get("title");
  const artist = params.get("artist");
  if (title && artist) {
    const videoId = await resolveSongVideo(title.slice(0, 160), artist.slice(0, 160));
    return Response.json({ videoId });
  }
  const year = Number(params.get("year"));
  if (!Number.isInteger(year) || year < 1928 || year > 1996) {
    return Response.json({ error: "Choose a birth year from 1928 through 1996." }, { status: 400 });
  }
  const data = await loadMadeYouYear(year);
  return Response.json(data);
}
