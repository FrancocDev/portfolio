/**
 * Server-only wrapper around the official TypeSafe SDK (Jev / System One).
 *
 * The API key is read from TYPESAFE_API_KEY at request time and never leaves
 * this module: it is not exposed to the client, not embedded in URLs, and the
 * SDK logger is disabled so request bodies are never written to logs.
 */

import {
  APIError,
  APITimeoutError,
  APIUserAbortError,
  RateLimitError,
  TypeSafeClient,
  type EntryType,
  type Questions,
  type SystemOneResult,
} from "@typesafe-ai/sdk";
import { LabHttpError } from "./http";
import { LAB_ERROR_MESSAGES } from "./models";

/** Total wall-clock budget for one provider call, including retries. */
const JEV_BUDGET_MS = 12_000;
/** Per-attempt timeout handed to the SDK. */
const JEV_ATTEMPT_TIMEOUT_MS = 8_000;
/** One retry covers a transient 429/5xx without blowing the total budget. */
const JEV_MAX_RETRIES = 1;

let cachedClient: TypeSafeClient | null = null;

/** Whether the server has a usable TypeSafe API key configured. */
export function isJevConfigured(): boolean {
  return Boolean(process.env.TYPESAFE_API_KEY?.trim());
}

function getClient(): TypeSafeClient {
  if (cachedClient) return cachedClient;
  if (!isJevConfigured()) {
    throw new LabHttpError(
      503,
      "missing_api_key",
      LAB_ERROR_MESSAGES.missing_api_key
    );
  }
  cachedClient = new TypeSafeClient({
    logLevel: "off",
    timeout: JEV_ATTEMPT_TIMEOUT_MS,
  });
  return cachedClient;
}

/** Reset the memoized client (used by tests / after env changes). */
export function resetJevClient(): void {
  cachedClient = null;
}

/**
 * Run a System One (Jev) evaluation with bounded time, mapped errors, and a
 * server-measured latency receipt. Throws LabHttpError for every failure mode
 * so routes can translate it into a visible, safe JSON error.
 */
export async function runJev<Q extends Questions>(request: {
  state: EntryType;
  questions: Q;
}): Promise<{ result: SystemOneResult<Q>; latencyMs: number }> {
  const client = getClient();
  const startedAt = Date.now();

  try {
    const result = await client.systemOne(request, {
      timeout: JEV_ATTEMPT_TIMEOUT_MS,
      signal: AbortSignal.timeout(JEV_BUDGET_MS),
      retry: { maxRetries: JEV_MAX_RETRIES },
    });
    return { result, latencyMs: Date.now() - startedAt };
  } catch (error) {
    throw mapJevError(error, Date.now() - startedAt);
  }
}

function mapJevError(error: unknown, latencyMs: number): LabHttpError {
  if (error instanceof LabHttpError) return error;

  if (error instanceof APITimeoutError || error instanceof APIUserAbortError) {
    return new LabHttpError(
      504,
      "provider_timeout",
      LAB_ERROR_MESSAGES.provider_timeout
    );
  }

  if (error instanceof APIError) {
    if (error.status === 401 || error.status === 403) {
      return new LabHttpError(
        503,
        "invalid_api_key",
        LAB_ERROR_MESSAGES.invalid_api_key
      );
    }
    if (error.status === 429) {
      const retryAfterMs =
        (error instanceof RateLimitError ? error.retryAfterMs : undefined) ??
        5_000;
      return new LabHttpError(
        429,
        "provider_busy",
        LAB_ERROR_MESSAGES.provider_busy,
        { "Retry-After": String(Math.max(1, Math.ceil(retryAfterMs / 1000))) }
      );
    }
    if (error.status >= 500) {
      return new LabHttpError(
        502,
        "provider_unavailable",
        LAB_ERROR_MESSAGES.provider_unavailable
      );
    }
    return new LabHttpError(400, "invalid_input", LAB_ERROR_MESSAGES.invalid_input);
  }

  // Connection-level failures (DNS, TLS, reset) land here.
  if (latencyMs >= JEV_BUDGET_MS) {
    return new LabHttpError(
      504,
      "provider_timeout",
      LAB_ERROR_MESSAGES.provider_timeout
    );
  }
  return new LabHttpError(
    502,
    "provider_unavailable",
    LAB_ERROR_MESSAGES.provider_unavailable
  );
}
