/** Client-safe limits and constants for the Labs section. */

export const LABS_LIMITS = {
  /** Max characters accepted by each Jev-powered endpoint. */
  mergeVerdictMaxChars: 24_000,
  slopcheckMaxChars: 20_000,
  triageMaxChars: 8_000,
  /** Max raw JSON request body bytes accepted by the Jev endpoints. */
  requestMaxBytes: 64 * 1024,
} as const;

/** Shared rate limit applied per IP to the three Jev endpoints. */
export const LABS_RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 60 * 1000,
} as const;

export const LAB_IDS = [
  "merge-verdict",
  "slopcheck",
  "triage-console",
  "webhook-replay-lab",
] as const;

export type LabId = (typeof LAB_IDS)[number];
