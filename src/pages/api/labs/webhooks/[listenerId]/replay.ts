/**
 * Replay a captured delivery to an explicitly confirmed, publicly routable
 * target. SSRF protections live in ./webhook/targets; redirects are not
 * followed; the request and response are size- and time-bounded.
 */

import type { APIRoute } from "astro";
import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";
import { z } from "zod";
import { getClientIp, jsonResponse, readJsonBody } from "@/lib/labs/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { WEBHOOK_LIMITS } from "@/lib/labs/webhook/config";
import {
  redactQuery,
  redactSensitiveText,
  sanitizeReplayHeaders,
} from "@/lib/labs/webhook/redact";
import {
  getListener,
  isValidListenerId,
  WebhookStoreUnavailableError,
  webhookStoreAvailable,
} from "@/lib/labs/webhook/store";
import { checkTargetPublic } from "@/lib/labs/webhook/targets";
import type { ReplayResponseView } from "@/lib/labs/webhook/types";

export const prerender = false;

const ALLOWED_METHODS = ["POST", "PUT", "PATCH", "GET", "DELETE"] as const;

const schema = z.object({
  deliveryId: z.string().min(1),
  targetUrl: z.string().min(1).max(2_048),
  confirm: z.literal(true),
  method: z.enum(ALLOWED_METHODS).optional(),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().optional(),
});

/** Response headers considered safe to show and compare. */
const SAFE_RESPONSE_HEADERS = [
  "content-type",
  "content-length",
  "content-disposition",
  "cache-control",
  "date",
  "server",
  "retry-after",
  "x-request-id",
  "x-ratelimit-remaining",
  "x-powered-by",
];

async function readCapped(
  response: Response,
  maxBytes: number
): Promise<{ text: string; truncated: boolean }> {
  const reader = response.body?.getReader();
  if (!reader) return { text: "", truncated: false };
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const remaining = maxBytes - total;
    if (value.byteLength > remaining) {
      if (remaining > 0) chunks.push(value.subarray(0, remaining));
      total = maxBytes;
      truncated = true;
      await reader.cancel();
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder().decode(bytes);
  return { text: truncated ? `${text}… [truncated]` : text, truncated };
}

/** Connect through the exact vetted DNS answer; never resolve the hostname again. */
function requestPinned(
  url: URL,
  address: string,
  family: 4 | 6,
  method: string,
  headers: Record<string, string>,
  body: string,
  timeoutMs: number
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;
    const request = transport.request(
      url,
      {
        method,
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        lookup: (_hostname, _options, callback) =>
          callback(null, address, family),
      },
      incoming => {
        const responseHeaders = new Headers();
        for (const [name, value] of Object.entries(incoming.headers)) {
          if (Array.isArray(value))
            value.forEach(item => responseHeaders.append(name, item));
          else if (value !== undefined) responseHeaders.set(name, value);
        }
        const status = incoming.statusCode ?? 502;
        const bodyless = [204, 304].includes(status) || method === "HEAD";
        if (bodyless) incoming.resume();
        resolve(
          new Response(
            bodyless ? null : (Readable.toWeb(incoming) as ReadableStream),
            {
              status,
              statusText: incoming.statusMessage,
              headers: responseHeaders,
            }
          )
        );
      }
    );
    request.once("error", reject);
    if (!["GET", "HEAD"].includes(method)) request.write(body);
    request.end();
  });
}

export const POST: APIRoute = async ({ params, request, clientAddress }) => {
  try {
    if (!webhookStoreAvailable()) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "storage_unavailable",
            message:
              "Webhook replay is unavailable until shared storage is configured.",
          },
        },
        { status: 503 }
      );
    }
    const listenerId = params.listenerId;
    if (!isValidListenerId(listenerId)) {
      return jsonResponse(
        {
          ok: false,
          error: { code: "listener_not_found", message: "Listener not found." },
        },
        { status: 404 }
      );
    }

    const limit = await checkRateLimit(
      getClientIp(request, clientAddress),
      "webhook-replay",
      {
        maxRequests: 20,
        windowMs: 60 * 1000,
      }
    );
    if (limit.limited) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "rate_limited",
            message: "Too many replays. Wait a moment and try again.",
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))
            ),
          },
        }
      );
    }

    const raw = await readJsonBody(
      request,
      WEBHOOK_LIMITS.maxBodyBytes + 16 * 1024
    );
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "invalid_input",
            message: issue
              ? `${issue.path.join(".") || "input"}: ${issue.message}`
              : "Invalid replay request.",
          },
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const listener = await getListener(listenerId);
    const delivery = listener?.deliveries.find(
      entry => entry.id === input.deliveryId
    );
    if (!listener || !delivery) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "delivery_not_found",
            message: "That delivery no longer exists for this listener.",
          },
        },
        { status: 404 }
      );
    }

    const target = await checkTargetPublic(input.targetUrl);
    if (!target.ok) {
      return jsonResponse(
        { ok: false, error: { code: "unsafe_target", message: target.reason } },
        { status: 400 }
      );
    }

    const method = input.method ?? delivery.method;
    if (!ALLOWED_METHODS.includes(method as (typeof ALLOWED_METHODS)[number])) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "invalid_input",
            message: `Method must be one of ${ALLOWED_METHODS.join(", ")}.`,
          },
        },
        { status: 400 }
      );
    }

    const body = input.body ?? delivery.body;
    if (
      new TextEncoder().encode(body).byteLength > WEBHOOK_LIMITS.maxBodyBytes
    ) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "payload_too_large",
            message: "Replay body is too large.",
          },
        },
        { status: 413 }
      );
    }

    const { headers: forwardHeaders, dropped } = sanitizeReplayHeaders(
      input.headers ?? delivery.headers,
      { maxHeaders: WEBHOOK_LIMITS.maxReplayHeaders }
    );

    const startedAt = Date.now();
    let response: Response;
    try {
      response = await requestPinned(
        target.url,
        target.address,
        target.family,
        method,
        forwardHeaders,
        body,
        WEBHOOK_LIMITS.replayTimeoutMs
      );
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      return jsonResponse(
        {
          ok: false,
          error: {
            code: timedOut ? "replay_timeout" : "replay_failed",
            message: timedOut
              ? `The target did not respond within ${WEBHOOK_LIMITS.replayTimeoutMs / 1000}s.`
              : "The target could not be reached from the server.",
          },
        },
        { status: timedOut ? 504 : 502 }
      );
    }

    const latencyMs = Date.now() - startedAt;
    let capped: { text: string; truncated: boolean };
    try {
      capped = await readCapped(
        response,
        WEBHOOK_LIMITS.maxReplayResponseBytes
      );
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      return jsonResponse(
        {
          ok: false,
          error: {
            code: timedOut ? "replay_timeout" : "replay_failed",
            message: timedOut
              ? `The target did not respond within ${WEBHOOK_LIMITS.replayTimeoutMs / 1000}s.`
              : "The target response could not be read safely.",
          },
        },
        { status: timedOut ? 504 : 502 }
      );
    }

    const headers: Record<string, string> = {};
    for (const name of SAFE_RESPONSE_HEADERS) {
      const value = response.headers.get(name);
      if (value !== null)
        headers[name] = name === "location" ? redactQuery(value) : value;
    }

    const replay: ReplayResponseView = {
      targetUrl: `${target.url.origin}${target.url.pathname}${redactQuery(target.url.search)}`,
      status: response.status,
      statusText: response.statusText,
      headers,
      body: redactSensitiveText(capped.text),
      bodyTruncated: capped.truncated,
      latencyMs,
    };

    return jsonResponse({
      ok: true,
      replay,
      original: delivery.listenerResponse,
      droppedHeaders: dropped,
    });
  } catch (error) {
    if (error instanceof WebhookStoreUnavailableError) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "storage_unavailable",
            message:
              "Shared storage could not be reached. Replay is temporarily unavailable.",
          },
        },
        { status: 503 }
      );
    }
    return jsonResponse(
      {
        ok: false,
        error: { code: "internal_error", message: "Replay failed." },
      },
      { status: 500 }
    );
  }
};
