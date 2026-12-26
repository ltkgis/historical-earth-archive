import { ensureDb } from "@/lib/db";
import { adminConfigured, adminCookieHeader, checkAdminKey, makeAdminCookie } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = rateLimit(request, "admin-login", 8, 60_000);
  if (limited) return limited;
  await ensureDb();
  if (!(await adminConfigured())) {
    return Response.json(
      { error: "Admin key is not configured on this host yet." },
      { status: 503 },
    );
  }
  const body = (await request.json().catch(() => null)) as { key?: string } | null;
  const key = body?.key?.trim() ?? "";
  if (!(await checkAdminKey(key))) {
    return Response.json({ error: "Invalid admin key" }, { status: 401 });
  }
  const token = await makeAdminCookie();
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "content-type": "application/json",
      "set-cookie": adminCookieHeader(token),
    },
  });
}
