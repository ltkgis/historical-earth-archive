import { randomUUID } from "node:crypto";
import { ensureDb, sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { loadSubstackArticle, parseSubstackUrl } from "@/lib/substack";
import { parseRelatedPlaces } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, "substack-import", 3, 60_000);
  if (limited) return limited;
  await ensureDb();
  try {
    const body = (await request.json()) as {
      url?: string;
      contributor_name?: string;
      rights_attestation?: boolean;
      related_places?: unknown;
      date_label?: string;
      article_photos?: unknown;
    };
    const parsed = parseSubstackUrl(String(body.url ?? ""));
    if (!parsed) throw new Error("Paste a public Substack post URL.");
    if (!body.rights_attestation) throw new Error("Confirm you may share this public article.");
    const credit = String(body.contributor_name ?? "").trim();
    if (credit.length < 2) throw new Error("Add a public credit name.");
    const places = parseRelatedPlaces(body.related_places);
    if (!places.length) throw new Error("Click the map to add at least one story stop.");
    const article = await loadSubstackArticle(parsed.url);
    const id = `story-substack-${randomUUID()}`;
    const yearMatch = `${body.date_label ?? ""} ${article.published}`.match(/(1[89]\d{2}|20\d{2})/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
    await sql(
      `insert into media_items (
        id, title, media_type, capture_date, date_precision, capture_year, date_label,
        lat, lon, verification_status, license, rights_attestation, provenance, source_url,
        contributor_name, contributor_handle, collection_name, moderation_status,
        category, excerpt, related_places_json, world, culture_kind, description, article_photos_json
      ) values (
        $1,$2,'story',$3,'year',$4,$5,
        $6,$7,'candidate','external_embed_only',true,$8,$9,
        $10,$11,$12,'pending',
        'urban_architecture',$13,$14::jsonb,'earth','story',$15,$16::jsonb
      )`,
      [
        id,
        article.title.slice(0, 180),
        String(year),
        year,
        String(body.date_label ?? "").trim() || article.published || String(year),
        places[0].lat,
        places[0].lng,
        "Imported from a public Substack post.",
        parsed.url,
        credit.slice(0, 120),
        `https://${parsed.publication}.substack.com`,
        "Imported Substack stories",
        article.text.slice(0, 1200),
        JSON.stringify(places),
        article.text.slice(0, 4000),
        JSON.stringify(Array.isArray(body.article_photos) ? body.article_photos : []),
      ],
    );
    await sql(
      `insert into moderation_queue (id, media_item_id, kind, status, reason)
       values ($1, $2, 'submission', 'pending', $3)`,
      [randomUUID(), id, "Imported Substack story awaiting review"],
    );
    return Response.json({ ok: true, id, moderation_status: "pending" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not import that Substack story";
    return Response.json({ error: message }, { status: 400 });
  }
}
