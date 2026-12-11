import "server-only";

/** Small helpers shared by the API routes: origin checks, client IP, JSON bodies, rate limits. */

export function json(data: unknown, init?: number | ResponseInit) {
  const base: ResponseInit = typeof init === "number" ? { status: init } : (init ?? {});
  return Response.json(data, { ...base, headers: { "cache-control": "no-store", ...base.headers } });
}

export function problem(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return json({ error: { code, message, ...extra } }, status);
}

/**
 * CSRF guard for state-changing requests: the browser must say the request came
 * from this site. Browsers always send Origin on cross-site POST/PATCH/DELETE, and
 * Sec-Fetch-Site on same-origin ones, so a forged form post from elsewhere fails.
 */
export function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return req.headers.get("sec-fetch-site") === "same-origin";
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** Parse a JSON body with a size cap; null when it isn't JSON or is too large. */
export async function readJson(req: Request, maxBytes = 8_192): Promise<unknown | null> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Public base URL for links in emails: env first, else the request's own origin. */
export function siteUrl(req: Request) {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const u = new URL(req.url);
  return `${u.protocol}//${req.headers.get("x-forwarded-host") ?? u.host}`;
}

/* ------------------------------------------------------------ rate limit */

type Bucket = { count: number; resetAt: number };
const g = globalThis as unknown as { __wokRateLimit?: Map<string, Bucket> };
const buckets = (g.__wokRateLimit ??= new Map());

/**
 * Fixed-window limiter, in memory per server instance. Good enough for one
 * Node server or a quiet Vercel deployment; swap for a shared store (Upstash,
 * Vercel KV) if traffic is spread over many instances.
 */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (buckets.size > 5_000) for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count++;
  return { ok: b.count <= limit, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
}

export function tooMany(retryAfter: number) {
  return json(
    { error: { code: "RATE_LIMITED", message: "Too many attempts. Please wait a minute and try again." } },
    { status: 429, headers: { "retry-after": String(retryAfter) } },
  );
}
