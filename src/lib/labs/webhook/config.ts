/** Client-safe limits and copy for the Webhook Replay Lab. */

export const WEBHOOK_LIMITS = {
  /** Listener lifetime; deliveries are deleted when it elapses. */
  listenerTtlMs: 60 * 60 * 1000,
  /** Maximum deliveries retained per listener. */
  maxDeliveries: 50,
  /** Maximum captured request body per delivery. */
  maxBodyBytes: 256 * 1024,
  /** Maximum captured request headers per delivery. */
  maxCaptureHeaders: 40,
  /** Replay request timeout. */
  replayTimeoutMs: 10_000,
  /** Maximum replay response bytes returned to the browser. */
  maxReplayResponseBytes: 64 * 1024,
  /** Maximum headers forwarded on a replay. */
  maxReplayHeaders: 20,
  /** Inbox polling interval. */
  pollIntervalMs: 2_500,
  /** Listener creation rate limit, per IP. */
  createRateLimit: { maxRequests: 15, windowMs: 60 * 1000 },
  /** Incoming webhook rate limit, per listener. */
  receiveRateLimit: { maxRequests: 120, windowMs: 60 * 1000 },
} as const;

/** Base path of the public receiver endpoint. */
export const WEBHOOK_RECEIVE_BASE = "/api/labs/webhooks";
