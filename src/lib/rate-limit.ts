import { kv } from "@vercel/kv";

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

interface RateLimitResult {
  limited: boolean;
  remaining: number;
  resetAt: number;
}

function getKey(ip: string, prefix: string): string {
  return `ratelimit:${prefix}:${ip}`;
}

function nowMs(): number {
  return Date.now();
}

/**
 * Serverless-friendly rate limiting using Vercel KV (Redis).
 * Falls back to in-memory Map if KV is not configured.
 */
export async function checkRateLimit(
  ip: string,
  prefix: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const key = getKey(ip, prefix);
  const now = nowMs();
  const windowStart = now - config.windowMs;

  // Try KV first
  try {
    // Remove entries outside the window
    await kv.zremrangebyscore(key, 0, windowStart);

    // Count entries in current window
    const count = await kv.zcard(key);

    if (count >= config.maxRequests) {
      // Get oldest entry to calculate reset time
      const oldest = await kv.zrange(key, 0, 0, { withScores: true });
      const oldestEntry = oldest[0] as { score: number } | undefined;
      const resetAt = oldestEntry ? oldestEntry.score + config.windowMs : now + config.windowMs;

      return { limited: true, remaining: 0, resetAt };
    }

    // Add current request timestamp
    await kv.zadd(key, { score: now, member: String(now) });
    await kv.expire(key, Math.ceil(config.windowMs / 1000));

    return {
      limited: false,
      remaining: config.maxRequests - count - 1,
      resetAt: now + config.windowMs,
    };
  } catch {
    // KV not configured — fallback to in-memory (best effort, not shared across instances)
    return memoryRateLimit(ip, prefix, config);
  }
}

// In-memory fallback for local dev or when KV is not configured
const memoryStore = new Map<string, number[]>();

function memoryRateLimit(
  ip: string,
  prefix: string,
  config: RateLimitConfig
): RateLimitResult {
  const key = getKey(ip, prefix);
  const now = nowMs();
  const windowStart = now - config.windowMs;

  const existing = memoryStore.get(key) ?? [];
  const recent = existing.filter((t) => t > windowStart);

  if (recent.length >= config.maxRequests) {
    const resetAt = recent[0] + config.windowMs;
    memoryStore.set(key, recent);
    return { limited: true, remaining: 0, resetAt };
  }

  recent.push(now);
  memoryStore.set(key, recent);

  return {
    limited: false,
    remaining: config.maxRequests - recent.length,
    resetAt: now + config.windowMs,
  };
}
