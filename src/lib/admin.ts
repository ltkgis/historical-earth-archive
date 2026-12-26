import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { sql } from "./db";

const COOKIE = "archive_admin";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

async function getSecret(name: string): Promise<string> {
  const existing = await sql<{ value: string }>("select value from app_secrets where name = $1", [name]);
  if (existing[0]?.value) return existing[0].value;
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing", [name, value]);
  const again = await sql<{ value: string }>("select value from app_secrets where name = $1", [name]);
  return again[0]?.value ?? value;
}

export async function resolveAdminKey(): Promise<string | null> {
  const envKey = process.env.ARCHIVE_ADMIN_KEY?.trim() ?? "";
  if (envKey) return envKey;
  if (published) return null;
  try {
    const existing = (await readFile(".local-admin-key", "utf8")).trim();
    if (existing) return existing;
  } catch {
    // create a local-only key for development on this machine
  }
  const generated = randomBytes(18).toString("base64url");
  await mkdir(".", { recursive: true });
  await writeFile(".local-admin-key", generated, { mode: 0o600 });
  return generated;
}

export async function adminConfigured(): Promise<boolean> {
  return (await resolveAdminKey()) !== null;
}

export async function checkAdminKey(candidate: string): Promise<boolean> {
  const key = await resolveAdminKey();
  if (!key || !candidate) return false;
  return safeEqual(candidate, key);
}

export async function makeAdminCookie(): Promise<string> {
  const secret = await getSecret("session_hmac");
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  const payload = String(exp);
  const sig = createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export async function cookieIsAdmin(cookieHeader: string | null): Promise<boolean> {
  if (!cookieHeader) return false;
  const match = cookieHeader.match(/(?:^|;\s*)archive_admin=([^;]+)/);
  if (!match) return false;
  const token = decodeURIComponent(match[1]);
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const secret = await getSecret("session_hmac");
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  return safeEqual(sig, expected);
}

export function adminCookieHeader(token: string): string {
  const secure = published ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=43200${secure}`;
}

export function clearAdminCookieHeader(): string {
  return `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

export async function requireAdmin(request: Request): Promise<Response | null> {
  const ok = await cookieIsAdmin(request.headers.get("cookie"));
  if (ok) return null;
  return Response.json({ error: "Admin key required" }, { status: 401 });
}
