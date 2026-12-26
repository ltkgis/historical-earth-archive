import { IMPORT_SCHEMA } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(IMPORT_SCHEMA, {
    headers: { "cache-control": "no-store" },
  });
}
