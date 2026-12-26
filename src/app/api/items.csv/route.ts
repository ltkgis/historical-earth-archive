import { ensureDb } from "@/lib/db";
import { filterExportItems, requestOrigin, toCsv } from "@/lib/export";
import { listApprovedItems } from "@/lib/items";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureDb();
  const csv = toCsv(filterExportItems(await listApprovedItems(), new URL(request.url).searchParams), requestOrigin(request));
  const download = new URL(request.url).searchParams.get("download") === "1";
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "cache-control": "no-store",
      ...(download ? { "content-disposition": 'attachment; filename="earth-archive.csv"' } : {}),
    },
  });
}
