const hits = new Map<string, { count: number; resetAt: number }>();

/**
 * Returns a 429 once an IP passes `limit` calls to `name` within the window, otherwise null.
 * Counts live in memory, so each server instance counts separately. A Vercel Firewall rule is the stronger limit.
 */
export function rateLimited(request: Request, name: string, limit: number, minutes: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [key, hit] of hits) if (hit.resetAt <= now) hits.delete(key);

  // Vercel sets x-real-ip itself, so visitors can't fake it.
  const key = `${name}:${request.headers.get("x-real-ip") ?? "local"}`;
  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + minutes * 60_000 });
    return null;
  }
  hit.count += 1;
  if (hit.count <= limit) return null;
  return Response.json(
    { error: "Too many tries. Wait a few minutes and try again." },
    { status: 429, headers: { "Retry-After": String(Math.ceil((hit.resetAt - now) / 1000)), "Cache-Control": "no-store" } },
  );
}
