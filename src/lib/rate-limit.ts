interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_KEYS = 5000;
const store = new Map<string, RateLimitBucket>();

function pruneStale(now: number, maxWindowMs: number): void {
  if (store.size < MAX_KEYS) return;
  for (const [key, bucket] of store.entries()) {
    const fresh = bucket.timestamps.filter((t) => now - t < maxWindowMs);
    if (fresh.length === 0) {
      store.delete(key);
    } else {
      bucket.timestamps = fresh;
    }
  }
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

/**
 * Sliding-window in-memory rate limiter for auth and sensitive mutation routes.
 */
export function checkRateLimit(
  key: string,
  options: { limit: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();
  const { limit, windowMs } = options;

  pruneStale(now, windowMs);

  const existing = store.get(key);
  const fresh = existing
    ? existing.timestamps.filter((t) => now - t < windowMs)
    : [];

  if (fresh.length >= limit) {
    const oldest = fresh[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    store.set(key, { timestamps: fresh });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  fresh.push(now);
  store.set(key, { timestamps: fresh });

  return {
    allowed: true,
    remaining: Math.max(0, limit - fresh.length),
    retryAfterSeconds: 0,
  };
}
