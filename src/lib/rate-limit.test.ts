import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { evalScript } = vi.hoisted(() => ({ evalScript: vi.fn() }));

vi.mock("@upstash/redis", () => ({
  Redis: class {
    createScript(script: string) {
      return {
        eval: (keys: string[], args: string[]) =>
          evalScript(script, keys, args),
      };
    }
  },
}));

import { checkRateLimit, resetRateLimitStore } from "./rate-limit";

const config = { maxRequests: 2, windowMs: 60_000 };

describe("checkRateLimit (in-memory fallback)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    resetRateLimitStore();
    evalScript.mockReset();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the limit", async () => {
    const first = await checkRateLimit("1.1.1.1", "chat", config);
    expect(first.limited).toBe(false);
    expect(first.remaining).toBe(1);

    const second = await checkRateLimit("1.1.1.1", "chat", config);
    expect(second.limited).toBe(false);
    expect(second.remaining).toBe(0);
  });

  it("blocks requests over the limit and reports a future reset time", async () => {
    await checkRateLimit("2.2.2.2", "chat", config);
    await checkRateLimit("2.2.2.2", "chat", config);

    const third = await checkRateLimit("2.2.2.2", "chat", config);
    expect(third.limited).toBe(true);
    expect(third.remaining).toBe(0);
    expect(third.resetAt).toBeGreaterThan(Date.now());
  });

  it("frees the window once it elapses", async () => {
    await checkRateLimit("3.3.3.3", "chat", config);
    await checkRateLimit("3.3.3.3", "chat", config);
    expect((await checkRateLimit("3.3.3.3", "chat", config)).limited).toBe(
      true
    );

    vi.advanceTimersByTime(60_001);

    const next = await checkRateLimit("3.3.3.3", "chat", config);
    expect(next.limited).toBe(false);
  });

  it("tracks IPs independently", async () => {
    await checkRateLimit("4.4.4.4", "chat", config);
    await checkRateLimit("4.4.4.4", "chat", config);

    const other = await checkRateLimit("5.5.5.5", "chat", config);
    expect(other.limited).toBe(false);
  });

  it("checks and records a Redis request with one atomic script call", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    evalScript.mockResolvedValue([0, 1, Date.now() + config.windowMs]);

    const result = await checkRateLimit("6.6.6.6", "labs", config);

    expect(result).toEqual({
      limited: false,
      remaining: 1,
      resetAt: Date.now() + config.windowMs,
    });
    expect(evalScript).toHaveBeenCalledTimes(1);
    const call = evalScript.mock.calls[0];
    expect(call).toBeDefined();
    const [script, keys, args] = call;
    expect(script).toContain("ZREMRANGEBYSCORE");
    expect(script).toContain("ZADD");
    expect(keys).toEqual(["ratelimit:labs:6.6.6.6"]);
    expect(args).toHaveLength(5);
  });

  it("returns the atomic Redis limit decision", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    evalScript.mockResolvedValue([1, 0, Date.now() + config.windowMs]);

    const result = await checkRateLimit("7.7.7.7", "labs", config);

    expect(result.limited).toBe(true);
    expect(result.remaining).toBe(0);
    expect(evalScript).toHaveBeenCalledTimes(1);
  });
});
