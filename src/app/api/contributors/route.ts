import { ensureDb, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureDb();
  const rows = await sql<{
    contributor_name: string;
    contributor_handle: string | null;
    pin_count: string;
    verified_count: string;
    earliest_year: number;
  }>(
    `select contributor_name,
            max(contributor_handle) as contributor_handle,
            count(*)::text as pin_count,
            count(*) filter (
              where verification_status in ('exact_georeferenced', 'community_verified')
            )::text as verified_count,
            min(capture_year) as earliest_year
     from media_items
     where moderation_status = 'approved'
     group by contributor_name
     order by count(*) desc, contributor_name asc`,
  );
  return Response.json({
    contributors: rows.map((row) => ({
      contributor_name: row.contributor_name,
      contributor_handle: row.contributor_handle,
      pin_count: Number(row.pin_count),
      verified_count: Number(row.verified_count),
      earliest_year: Number(row.earliest_year),
    })),
  });
}
