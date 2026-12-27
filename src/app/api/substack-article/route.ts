import { loadSubstackArticle } from "@/lib/substack";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = rateLimit(request, "substack", 30, 60_000);
  if (limited) return limited;
  const url = new URL(request.url).searchParams.get("url") ?? "";
  try {
    const article = await loadSubstackArticle(url);
    return Response.json({ article });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the Substack article";
    return Response.json({ error: message }, { status: 400 });
  }
}
