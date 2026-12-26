import { fetchPublicText, limitGeoparse, scanLocations } from "@/lib/geoparse";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = limitGeoparse(request);
  if (limited) return limited;
  try {
    const body = (await request.json()) as { text?: unknown; url?: unknown };
    let text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text && typeof body.url === "string" && body.url.trim()) {
      text = await fetchPublicText(body.url.trim());
    }
    if (text.length < 8) {
      return Response.json({ error: "Paste article text or a public https URL to scan." }, { status: 400 });
    }
    const places = await scanLocations(text.slice(0, 12000));
    return Response.json({ places, excerpt: text.slice(0, 400) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not scan locations";
    return Response.json({ error: message }, { status: 400 });
  }
}
