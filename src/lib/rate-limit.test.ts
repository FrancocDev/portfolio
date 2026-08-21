import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit } from "./rate-limit";

const config = { maxRequests: 2, windowMs: 60_000 };

describe("checkRateLimit (in-memory fallback)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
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
});
