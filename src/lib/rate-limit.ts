const hits = new Map<string, number[]>();

export function rateLimit(request: Request, key: string, limit: number, windowMs: number): Response | null {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const bucket = `${key}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(bucket) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    return Response.json({ error: "Too many requests. Please wait and try again." }, { status: 429 });
  }
  recent.push(now);
  hits.set(bucket, recent);
  return null;
}
