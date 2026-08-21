import { Redis } from "@upstash/redis";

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

let redisClient: Redis | null = null;

function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redisClient = new Redis({ url, token });
  return redisClient;
}

/**
 * Serverless-friendly rate limiting using Upstash Redis (via Vercel Marketplace).
 * Falls back to in-memory Map if Redis is not configured.
 */
export async function checkRateLimit(
  ip: string,
  prefix: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const key = getKey(ip, prefix);
  const now = nowMs();
  const windowStart = now - config.windowMs;

  const redis = getRedis();

  if (redis) {
    try {
      // Remove entries outside the window
      await redis.zremrangebyscore(key, 0, windowStart);

      // Count entries in current window
      const count = await redis.zcard(key);

      if (count >= config.maxRequests) {
        // Get oldest entry to calculate reset time
        const oldest = await redis.zrange(key, 0, 0, { withScores: true });
        const oldestEntry = oldest[0] as { score: number } | undefined;
        const resetAt = oldestEntry ? oldestEntry.score + config.windowMs : now + config.windowMs;

        return { limited: true, remaining: 0, resetAt };
      }

      // Add current request timestamp
      await redis.zadd(key, { score: now, member: String(now) });
      await redis.expire(key, Math.ceil(config.windowMs / 1000));

      return {
        limited: false,
        remaining: config.maxRequests - count - 1,
        resetAt: now + config.windowMs,
      };
    } catch {
      // Redis error — fallback to in-memory
    }
  }

  // In-memory fallback for local dev or when Redis is not configured
  return memoryRateLimit(ip, prefix, config);
}

// In-memory fallback for local dev or when Redis is not configured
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
