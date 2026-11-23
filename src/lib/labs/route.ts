/**
 * Shared factory for the three Jev-powered Labs API routes (server-only).
 * Centralizes: API-key gating, rate limiting, payload limits, input
 * validation, timeouts, and the visible error envelope.
 */

import type { APIRoute } from "astro";
import type { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { LABS_LIMITS, LABS_RATE_LIMIT } from "./config";
import {
  getClientIp,
  LabHttpError,
  jsonResponse,
  rateLimitResponse,
  readJsonBody,
} from "./http";
import { isJevConfigured, runJev } from "./jev";
import type { LabReceipt, LabSuccess } from "./models";
import { LAB_ERROR_MESSAGES } from "./models";

export interface JevRouteConfig<TInput, TResult> {
  /** Zod schema for the request payload (enforces per-lab character limits). */
  schema: z.ZodType<TInput>;
  /**
   * Per-IP rate limit bucket. Defaults to the shared Labs bucket; other
   * features (e.g. site search) pass their own so they don't starve the labs.
   */
  rateLimit?: {
    prefix: string;
    maxRequests: number;
    windowMs: number;
  };
  /** Builds state + questions, runs Jev, and maps the answers. */
  evaluate: (input: TInput) => Promise<{
    result: TResult;
    model: string;
    usage: { input_tokens: number; output_tokens: number };
  }>;
}

export function createJevRoute<TInput, TResult>(
  config: JevRouteConfig<TInput, TResult>
): APIRoute {
  return async ({ request, clientAddress }) => {
    const startedAt = Date.now();
    try {
      if (!isJevConfigured()) {
        throw new LabHttpError(
          503,
          "missing_api_key",
          LAB_ERROR_MESSAGES.missing_api_key
        );
      }

      const ip = getClientIp(request, clientAddress);
      const { prefix, ...limitConfig } = config.rateLimit ?? {
        prefix: "labs",
        ...LABS_RATE_LIMIT,
      };
      const limit = await checkRateLimit(ip, prefix, limitConfig);
      if (limit.limited) {
        return rateLimitResponse(limit.resetAt - Date.now());
      }

      const raw = await readJsonBody(request, LABS_LIMITS.requestMaxBytes);
      const parsed = config.schema.safeParse(raw);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new LabHttpError(
          400,
          "invalid_input",
          issue
            ? `${issue.path.join(".") || "input"}: ${issue.message}`
            : LAB_ERROR_MESSAGES.invalid_input
        );
      }

      const { result, model, usage } = await config.evaluate(parsed.data);

      const receipt: LabReceipt = {
        model,
        usage: {
          inputTokens: usage.input_tokens,
          outputTokens: usage.output_tokens,
        },
        latencyMs: Date.now() - startedAt,
        latencySource: "server-measured",
      };

      const body: LabSuccess<TResult> = { ok: true, result, receipt };
      return jsonResponse(body);
    } catch (error) {
      if (error instanceof LabHttpError) {
        return jsonResponse(
          { ok: false, error: { code: error.code, message: error.message } },
          { status: error.status, headers: error.headers }
        );
      }
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "internal_error",
            message: "Something went wrong while evaluating the input.",
          },
        },
        { status: 500 }
      );
    }
  };
}

export { runJev };
