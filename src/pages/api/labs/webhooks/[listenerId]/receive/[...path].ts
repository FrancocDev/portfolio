/**
 * Public webhook receiver: captures deliveries for an ephemeral listener.
 *
 * Limits: listener must exist, per-listener rate limit, hard body cap,
 * header cap, redacted capture of common secrets, fixed retention.
 */

import type { APIRoute } from "astro";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  jsonResponse,
  rateLimitResponse,
  readBoundedBody,
  LabHttpError,
} from "@/lib/labs/http";
import {
  WEBHOOK_LIMITS,
  WEBHOOK_RECEIVE_BASE,
} from "@/lib/labs/webhook/config";
import {
  byteLength,
  captureHeaders,
  redactQuery,
  redactSensitiveText,
  truncateBody,
} from "@/lib/labs/webhook/redact";
import {
  appendDelivery,
  getListener,
  isValidListenerId,
  patchDelivery,
  webhookStoreAvailable,
} from "@/lib/labs/webhook/store";
import type { DeliveryResponseMeta } from "@/lib/labs/webhook/types";

export const prerender = false;

function unknownListener(): Response {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: "listener_not_found",
        message:
          "No active listener at this URL. Listeners are short-lived; create a new one.",
      },
    },
    { status: 404 }
  );
}

function tooLarge(): Response {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: "payload_too_large",
        message: `Body exceeds the ${WEBHOOK_LIMITS.maxBodyBytes} byte capture limit.`,
      },
    },
    { status: 413 }
  );
}

export const ALL: APIRoute = async ({ params, request }) => {
  if (!webhookStoreAvailable()) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "storage_unavailable",
          message:
            "Webhook listeners are unavailable until shared storage is configured.",
        },
      },
      { status: 503 }
    );
  }
  const startedAt = Date.now();
  const listenerId = params.listenerId;

  if (!isValidListenerId(listenerId)) return unknownListener();

  const limit = await checkRateLimit(
    listenerId,
    "webhook-receive",
    WEBHOOK_LIMITS.receiveRateLimit
  );
  if (limit.limited) {
    return rateLimitResponse(limit.resetAt - Date.now());
  }

  let listener: Awaited<ReturnType<typeof getListener>>;
  try {
    listener = await getListener(listenerId);
  } catch {
    return storageUnavailable();
  }
  if (!listener) return unknownListener();

  let raw: string;
  try {
    raw = await readBoundedBody(request, WEBHOOK_LIMITS.maxBodyBytes);
  } catch (error) {
    if (error instanceof LabHttpError && error.status === 413)
      return tooLarge();
    throw error;
  }

  const receivePrefix = `${WEBHOOK_RECEIVE_BASE}/${listenerId}/receive`;
  const url = new URL(request.url);
  const deliveryPath = url.pathname.startsWith(receivePrefix)
    ? url.pathname.slice(receivePrefix.length) || "/"
    : url.pathname;

  const truncated = truncateBody(redactSensitiveText(raw));

  let delivery: Awaited<ReturnType<typeof appendDelivery>>;
  try {
    delivery = await appendDelivery(listenerId, {
      receivedAt: startedAt,
      method: request.method.toUpperCase(),
      path: deliveryPath,
      query: redactQuery(url.search),
      headers: captureHeaders(request.headers, {
        maxHeaders: WEBHOOK_LIMITS.maxCaptureHeaders,
      }),
      body: truncated.body,
      bodyBytes: byteLength(raw),
      bodyTruncated: truncated.truncated,
      listenerResponse: {
        status: 200,
        statusText: "OK",
        contentType: "application/json; charset=utf-8",
        body: "",
        latencyMs: 0,
      },
    });
  } catch {
    return storageUnavailable();
  }

  if (!delivery) return unknownListener();

  const responseBody = JSON.stringify({ ok: true, deliveryId: delivery.id });
  const responseMeta: DeliveryResponseMeta = {
    status: 200,
    statusText: "OK",
    contentType: "application/json; charset=utf-8",
    body: responseBody,
    latencyMs: Date.now() - startedAt,
  };
  try {
    await patchDelivery(listenerId, delivery.id, responseMeta);
  } catch {
    return storageUnavailable();
  }

  return jsonResponse(JSON.parse(responseBody) as unknown, {
    headers: { "x-lab-delivery": delivery.id },
  });
};

function storageUnavailable(): Response {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: "storage_unavailable",
        message:
          "Shared storage could not be reached. The delivery was not confirmed; try again later.",
      },
    },
    { status: 503 }
  );
}
