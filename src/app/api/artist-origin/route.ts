import { lookupArtistOrigin } from "@/lib/artist-origin-lookup";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "artist-origin", 40, 60_000);
  if (limited) return limited;
  const artist = (new URL(request.url).searchParams.get("artist") ?? "").trim().slice(0, 160);
  if (!artist) return Response.json({ error: "Add an artist name." }, { status: 400 });
  const country = await lookupArtistOrigin(artist);
  return Response.json({ artist, country });
}
