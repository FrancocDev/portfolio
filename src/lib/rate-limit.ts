import { randomUUID } from "node:crypto";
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

const RATE_LIMIT_SCRIPT = `
local now = tonumber(ARGV[1])
local windowStart = tonumber(ARGV[2])
local windowMs = tonumber(ARGV[3])
local maxRequests = tonumber(ARGV[4])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', windowStart)
local count = tonumber(redis.call('ZCARD', KEYS[1]))

if count >= maxRequests then
  local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  local resetAt = now + windowMs
  if #oldest >= 2 then resetAt = tonumber(oldest[2]) + windowMs end
  return {1, 0, resetAt}
end

redis.call('ZADD', KEYS[1], now, ARGV[5])
redis.call('EXPIRE', KEYS[1], math.ceil(windowMs / 1000))
return {0, maxRequests - count - 1, now + windowMs}
`;

let redisClient: Redis | null | undefined;

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    redisClient = null;
    return redisClient;
  }
  redisClient = new Redis({
    url,
    token,
    retry: { retries: 0 },
    signal: () => AbortSignal.timeout(2_000),
  });
  return redisClient;
}

/** Test seam for environment changes and isolated rate-limit tests. */
export function resetRateLimitStore(): void {
  redisClient = undefined;
  memoryStore.clear();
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
      const [limited, remaining, resetAt] = await redis
        .createScript<[number, number, number]>(RATE_LIMIT_SCRIPT)
        .eval(
          [key],
          [
            String(now),
            String(windowStart),
            String(config.windowMs),
            String(config.maxRequests),
            randomUUID(),
          ]
        );
      return {
        limited: limited === 1,
        remaining,
        resetAt,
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
  const recent = existing.filter(t => t > windowStart);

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
