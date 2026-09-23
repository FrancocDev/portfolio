import type { APIRoute } from "astro";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, jsonResponse, rateLimitResponse } from "@/lib/labs/http";
import { WEBHOOK_LIMITS } from "@/lib/labs/webhook/config";
import {
  createListener,
  webhookStoreAvailable,
} from "@/lib/labs/webhook/store";
import { getWebhookPublicOrigin } from "@/lib/labs/webhook/url";
import type { ListenerView } from "@/lib/labs/webhook/types";

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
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
  const ip = getClientIp(request, clientAddress);
  const limit = await checkRateLimit(
    ip,
    "webhook-listener",
    WEBHOOK_LIMITS.createRateLimit
  );
  if (limit.limited) {
    return rateLimitResponse(limit.resetAt - Date.now());
  }

  let listener: Awaited<ReturnType<typeof createListener>>;
  try {
    listener = await createListener();
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "storage_unavailable",
          message:
            "Shared storage could not be reached. No listener was created; try again later.",
        },
      },
      { status: 503 }
    );
  }
  const origin = getWebhookPublicOrigin(request.url, process.env);

  const view: ListenerView = {
    ...listener,
    receiveUrl: `${origin}/api/labs/webhooks/${listener.id}/receive`,
  };

  return jsonResponse({ ok: true, listener: view }, { status: 201 });
};
