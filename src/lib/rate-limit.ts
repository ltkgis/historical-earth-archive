const hits = new Map<string, number[]>();

export function rateLimit(request: Request, key: string, limit: number, windowMs: number): Response | null {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  const now = Date.now();
  const buckets = [`${key}:${ip}`, `${key}:all`];
  const caps = [limit, Math.max(limit * 4, limit)];
  for (let index = 0; index < buckets.length; index += 1) {
    const recent = (hits.get(buckets[index]) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= caps[index]) {
      return Response.json({ error: "Too many requests. Please wait and try again." }, { status: 429 });
    }
  }
  for (const bucket of buckets) {
    const recent = (hits.get(bucket) ?? []).filter((t) => now - t < windowMs);
    recent.push(now);
    hits.set(bucket, recent);
  }
  return null;
}
