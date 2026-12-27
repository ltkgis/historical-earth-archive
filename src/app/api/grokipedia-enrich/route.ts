import { enrichFromGrokipedia } from "@/lib/grokipedia-enrich";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "grokipedia-enrich", 40, 60_000);
  if (limited) return limited;
  const params = new URL(request.url).searchParams;
  const name = (params.get("name") ?? "").trim().slice(0, 160);
  const kind = params.get("kind") === "author" ? "author" : params.get("kind") === "director" ? "director" : "artist";
  if (!name) return Response.json({ error: "Add a name." }, { status: 400 });
  const data = await enrichFromGrokipedia(name, kind);
  return Response.json(data);
}
