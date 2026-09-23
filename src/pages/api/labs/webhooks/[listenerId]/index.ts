import type { APIRoute } from "astro";
import { jsonResponse } from "@/lib/labs/http";
import {
  deleteListener,
  getListener,
  isValidListenerId,
  webhookStoreAvailable,
} from "@/lib/labs/webhook/store";
import type { ListenerView } from "@/lib/labs/webhook/types";

export const prerender = false;

const notFound = () =>
  jsonResponse(
    {
      ok: false,
      error: {
        code: "listener_not_found",
        message:
          "This listener does not exist or has expired. Ephemeral listeners are deleted at expiry.",
      },
    },
    { status: 404 }
  );

export const GET: APIRoute = async ({ params, request }) => {
  if (!webhookStoreAvailable()) return storageUnavailable();
  const id = params.listenerId;
  if (!isValidListenerId(id)) return notFound();

  let listener: Awaited<ReturnType<typeof getListener>>;
  try {
    listener = await getListener(id);
  } catch {
    return storageUnavailable();
  }
  if (!listener) return notFound();

  const view: ListenerView = {
    ...listener,
    receiveUrl: `${new URL(request.url).origin}${WEBHOOK_RECEIVE_PATH(id)}`,
  };

  return jsonResponse({ ok: true, listener: view });
};

export const DELETE: APIRoute = async ({ params }) => {
  if (!webhookStoreAvailable()) return storageUnavailable();
  const id = params.listenerId;
  if (!isValidListenerId(id)) return notFound();

  let deleted: boolean;
  try {
    deleted = await deleteListener(id);
  } catch {
    return storageUnavailable();
  }
  if (!deleted) return notFound();

  return jsonResponse({ ok: true, deleted: true });
};

function WEBHOOK_RECEIVE_PATH(id: string): string {
  return `/api/labs/webhooks/${id}/receive`;
}

function storageUnavailable(): Response {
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
