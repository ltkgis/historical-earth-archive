import { lookupArtistPortrait } from "@/lib/artist-portrait";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "artist-portrait", 120, 60_000);
  if (limited) return limited;
  const artist = (new URL(request.url).searchParams.get("artist") ?? "").trim().slice(0, 160);
  if (artist.length < 1) return Response.json({ error: "Add an artist name." }, { status: 400 });
  const portrait = await lookupArtistPortrait(artist);
  return Response.json(portrait);
}
