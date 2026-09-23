import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  ClipboardCopy,
  Inbox,
  Radio,
  ShieldCheck,
  ShieldX,
  Trash2,
} from "lucide-react";
import {
  WEBHOOK_LIMITS,
  WEBHOOK_RECEIVE_BASE,
} from "@/lib/labs/webhook/config";
import {
  validateStripeSignature,
  type StripeSignatureCheck,
} from "@/lib/labs/webhook/signature";
import type {
  Delivery,
  ListenerView,
  ReplayResponseView,
} from "@/lib/labs/webhook/types";
import { LabErrorBanner, type LabErrorView } from "./lab-ui";

interface ReplayResult {
  replay: ReplayResponseView;
  original: {
    status: number;
    statusText: string;
    contentType: string | null;
    body: string;
    latencyMs: number;
  };
  droppedHeaders: string[];
}

class WebhookApiError extends Error {
  constructor(
    readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "WebhookApiError";
  }
}

type Phase = "idle" | "creating" | "active" | "deleting";

async function api<T extends { ok: boolean }>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(path, init);
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: { code?: string; message?: string } })
    | null;

  if (!payload || !payload.ok) {
    throw new WebhookApiError(
      payload?.error?.code ?? "request_failed",
      payload?.error?.message ?? "The request failed. Please try again."
    );
  }
  return payload;
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "expired";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export function WebhookReplayConsole() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [listener, setListener] = useState<ListenerView | null>(null);
  const [error, setError] = useState<LabErrorView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sendingSample, setSendingSample] = useState(false);

  const [secret, setSecret] = useState("");
  const [signature, setSignature] = useState<StripeSignatureCheck | null>(null);
  const [validating, setValidating] = useState(false);

  const [targetUrl, setTargetUrl] = useState("");
  const [replayBody, setReplayBody] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [replayPhase, setReplayPhase] = useState<"idle" | "running">("idle");
  const [replayResult, setReplayResult] = useState<ReplayResult | null>(null);
  const [replayError, setReplayError] = useState<string | null>(null);

  const active =
    (phase === "active" || phase === "deleting") && listener !== null;

  const deliveries = useMemo(
    () => [...(listener?.deliveries ?? [])].reverse(),
    [listener]
  );
  const selected: Delivery | undefined = useMemo(
    () => deliveries.find(entry => entry.id === selectedId),
    [deliveries, selectedId]
  );

  const refresh = useCallback(async (id: string): Promise<boolean> => {
    try {
      const payload = await api<{ ok: true; listener: ListenerView }>(
        `/api/labs/webhooks/${id}`
      );
      setListener(payload.listener);
      return true;
    } catch (err) {
      setListener(null);
      setPhase("idle");
      setError({
        code: err instanceof WebhookApiError ? err.code : "listener_not_found",
        message:
          err instanceof WebhookApiError
            ? err.message
            : "This listener expired or was deleted. Ephemeral listeners are removed at expiry — create a new one.",
      });
      return false;
    }
  }, []);

  // Poll the inbox while a listener is active.
  useEffect(() => {
    if (!active || !listener) return;

    const interval = setInterval(() => {
      void refresh(listener.id);
    }, WEBHOOK_LIMITS.pollIntervalMs);

    const clock = setInterval(() => setNowMs(Date.now()), 1000);

    return () => {
      clearInterval(interval);
      clearInterval(clock);
    };
  }, [active, listener, refresh]);

  // Auto-expire the local view when the TTL elapses.
  useEffect(() => {
    if (listener && nowMs >= listener.expiresAt && phase === "active") {
      setListener(null);
      setPhase("idle");
      setError({
        code: "listener_expired",
        message: "The listener reached its expiry time. Create a new one.",
      });
    }
  }, [listener, nowMs, phase]);

  const createListener = async () => {
    setPhase("creating");
    setError(null);
    setNotice(null);
    setReplayResult(null);
    setSelectedId(null);

    try {
      const payload = await api<{ ok: true; listener: ListenerView }>(
        "/api/labs/webhooks",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        }
      );
      setListener(payload.listener);
      setPhase("active");
      setNowMs(Date.now());
      setNotice(
        "Listener created. Point a provider at the URL below — deliveries appear here without a refresh."
      );
    } catch (err) {
      setPhase("idle");
      setError({
        code: err instanceof WebhookApiError ? err.code : "create_failed",
        message:
          err instanceof Error ? err.message : "Could not create a listener.",
      });
    }
  };

  const deleteListener = async () => {
    if (!listener) return;
    setPhase("deleting");
    try {
      await api(`/api/labs/webhooks/${listener.id}`, { method: "DELETE" });
      setListener(null);
      setSelectedId(null);
      setReplayResult(null);
      setPhase("idle");
      setNotice("Listener and its deliveries were deleted.");
    } catch (err) {
      setPhase("active");
      setError({
        code: err instanceof WebhookApiError ? err.code : "delete_failed",
        message:
          err instanceof Error ? err.message : "Could not delete the listener.",
      });
    }
  };

  const copyReceiveUrl = async () => {
    if (!listener) return;
    try {
      await navigator.clipboard.writeText(listener.receiveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      setNotice("Copy failed — select the URL manually.");
    }
  };

  const sendSampleDelivery = async () => {
    if (!listener) return;
    setSendingSample(true);
    setError(null);
    setNotice(null);
    try {
      const payload = await api<{ ok: true; deliveryId: string }>(
        `${WEBHOOK_RECEIVE_BASE}/${listener.id}/receive`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "payment_intent.succeeded",
            id: "evt_demo_01",
            data: {
              object: {
                id: "pi_demo_01",
                amount: 4200,
                currency: "usd",
              },
            },
          }),
        }
      );
      if (!(await refresh(listener.id))) return;
      setSelectedId(payload.deliveryId);
      setNotice(
        "Sample payment event sent to this ephemeral inbox. No replay target was contacted."
      );
    } catch (err) {
      setError({
        code:
          err instanceof WebhookApiError ? err.code : "sample_delivery_failed",
        message:
          err instanceof Error
            ? err.message
            : "Could not send the sample delivery.",
      });
    } finally {
      setSendingSample(false);
    }
  };

  const selectDelivery = (delivery: Delivery) => {
    setSelectedId(delivery.id);
    setSignature(null);
    setReplayResult(null);
    setReplayError(null);
    setConfirmed(false);
    setReplayBody(delivery.body);
  };

  const runValidation = async () => {
    if (!selected) return;
    setValidating(true);
    try {
      const result = await validateStripeSignature({
        payload: selected.body,
        header: selected.headers["stripe-signature"],
        secret,
      });
      setSignature(result);
    } finally {
      setValidating(false);
    }
  };

  const runReplay = async () => {
    if (!listener || !selected || !confirmed) return;
    setReplayPhase("running");
    setReplayError(null);
    setReplayResult(null);

    try {
      const payload = await api<{
        ok: true;
        replay: ReplayResponseView;
        original: ReplayResult["original"];
        droppedHeaders: string[];
      }>(`/api/labs/webhooks/${listener.id}/replay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryId: selected.id,
          targetUrl: targetUrl.trim(),
          confirm: true,
          headers: selected.headers,
          body: replayBody,
        }),
      });
      setReplayResult(payload);
    } catch (err) {
      setReplayError(
        err instanceof Error ? err.message : "Replay failed unexpectedly."
      );
    } finally {
      setReplayPhase("idle");
    }
  };

  const remaining = listener ? listener.expiresAt - nowMs : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* ── Listener lifecycle ─────────────────────────────── */}
      {!active ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Create a short-lived public listener, hand its URL to a provider,
            inspect what arrives, then replay a delivery to a target you
            control.
          </p>
          <button
            type="button"
            onClick={() => void createListener()}
            disabled={phase === "creating"}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 sm:w-auto"
          >
            <Radio className="size-4" aria-hidden="true" />
            {phase === "creating" ? "Creating…" : "Create listener"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="rounded-md border border-dashed border-border p-3">
            <div className="flex flex-col gap-2">
              <label htmlFor="listener-url" className="text-sm font-medium">
                Public receiver URL
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="listener-url"
                  readOnly
                  value={listener.receiveUrl}
                  onFocus={event => event.target.select()}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyReceiveUrl()}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {copied ? (
                    <ClipboardCheck className="size-4" aria-hidden="true" />
                  ) : (
                    <ClipboardCopy className="size-4" aria-hidden="true" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Expires in{" "}
                <span className="font-mono text-foreground tabular-nums">
                  {formatRemaining(remaining)}
                </span>{" "}
                · deliveries are deleted with the listener.
              </p>
            </div>
          </div>

          <details className="rounded-md border border-dashed border-border p-3 text-xs">
            <summary className="cursor-pointer text-sm font-medium">
              Send a test webhook with curl
            </summary>
            <pre className="mt-2 overflow-x-auto rounded bg-muted/60 p-2 font-mono text-[11px] leading-5">
              {`curl -X POST '${listener.receiveUrl}' \\
  -H 'content-type: application/json' \\
  -H 'stripe-signature: t=1700000000,v1=...' \\
  -d '{"event":"invoice.paid","amount":4200}'`}
            </pre>
          </details>

          <button
            type="button"
            onClick={() => void sendSampleDelivery()}
            disabled={sendingSample || phase === "deleting"}
            aria-label="Send a sample payment event to this ephemeral inbox"
            className="inline-flex items-center justify-center gap-2 self-start rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
          >
            {sendingSample ? "Sending sample…" : "Send sample to this inbox"}
          </button>
          <p className="-mt-2 text-xs text-muted-foreground">
            Sends one demo payment event to this listener only. It does not
            replay the event to a target.
          </p>

          <button
            type="button"
            onClick={() => void deleteListener()}
            disabled={phase === "deleting"}
            className="inline-flex items-center justify-center gap-2 self-start rounded-md border border-red-600/70 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 dark:border-red-400/70 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {phase === "deleting" ? "Deleting…" : "Delete listener now"}
          </button>
        </div>
      )}

      <LabErrorBanner error={error} />
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      {/* ── Inbox ──────────────────────────────────────────── */}
      <section aria-labelledby="inbox-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3
            id="inbox-heading"
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <Inbox className="size-4" aria-hidden="true" />
            Live inbox
          </h3>
          <span className="text-xs text-muted-foreground">
            {deliveries.length} / {WEBHOOK_LIMITS.maxDeliveries} retained
          </span>
        </div>

        {deliveries.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
            {active
              ? "No deliveries yet. Send a webhook to the URL above and it will show up here automatically."
              : "Create a listener to open the inbox."}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-dashed divide-border rounded-md border border-dashed border-border">
            {deliveries.map(delivery => (
              <li key={delivery.id}>
                <button
                  type="button"
                  onClick={() => selectDelivery(delivery)}
                  aria-pressed={delivery.id === selectedId}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                    delivery.id === selectedId ? "bg-accent" : ""
                  }`}
                >
                  <span className="font-mono">
                    #{delivery.order} {delivery.method} {delivery.path}
                    {delivery.query}
                  </span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <span>{delivery.bodyBytes} B</span>
                    <span className="font-mono tabular-nums">
                      {new Date(delivery.receivedAt).toLocaleTimeString()}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Inspector ──────────────────────────────────────── */}
      {selected && (
        <section
          aria-labelledby="inspector-heading"
          className="flex flex-col gap-4"
        >
          <h3 id="inspector-heading" className="text-sm font-semibold">
            Delivery #{selected.order} inspector
          </h3>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Headers
              </h4>
              <dl className="max-h-48 overflow-y-auto rounded-md border border-dashed border-border p-2 font-mono text-[11px] leading-5">
                {Object.entries(selected.headers).map(([name, value]) => (
                  <div key={name} className="flex gap-2">
                    <dt className="shrink-0 text-muted-foreground">{name}:</dt>
                    <dd className="break-all">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-[11px] text-muted-foreground">
                Common secrets (authorization, cookies, API keys) are redacted
                at capture time.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Body
              </h4>
              <pre className="max-h-48 overflow-auto rounded-md border border-dashed border-border bg-muted/40 p-2 font-mono text-[11px] leading-5 break-all whitespace-pre-wrap">
                {selected.body || "(empty body)"}
              </pre>
              <p className="text-[11px] text-muted-foreground">
                {selected.bodyBytes} bytes
                {selected.bodyTruncated &&
                  ` — stored truncated at ${WEBHOOK_LIMITS.maxBodyBytes} bytes`}
                .
              </p>
            </div>
          </div>

          {/* ── Signature validation ──────────────────────── */}
          <div className="flex flex-col gap-2 rounded-md border border-dashed border-border p-3">
            <h4 className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Signature validation (Stripe)
            </h4>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-1">
                <label htmlFor="stripe-secret" className="text-xs font-medium">
                  Endpoint secret
                </label>
                <input
                  id="stripe-secret"
                  type="password"
                  autoComplete="off"
                  value={secret}
                  onChange={event => setSecret(event.target.value)}
                  placeholder="whsec_…"
                  className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void runValidation()}
                disabled={validating || !secret.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
              >
                Validate
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              The secret stays in this browser tab and is never sent to the
              server. Validation runs locally with Web Crypto. Captured body
              fields that look like credentials are redacted, so signature
              verification only works when the original payload had no redacted
              value.
            </p>
            {selected.bodyTruncated && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                This body was stored truncated, so validation cannot be claimed
                for it.
              </p>
            )}
            {signature && (
              <p
                role="status"
                className={`flex items-start gap-2 rounded-md p-2 text-xs ${
                  signature.verified
                    ? "bg-green-600/10 text-green-700 dark:text-green-400"
                    : signature.status === "missing_secret"
                      ? "bg-muted text-muted-foreground"
                      : "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
                }`}
              >
                {signature.verified ? (
                  <ShieldCheck
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldX
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{signature.message}</span>
              </p>
            )}
          </div>

          {/* ── Replay ────────────────────────────────────── */}
          <div className="flex flex-col gap-3 rounded-md border border-dashed border-border p-3">
            <h4 className="text-sm font-medium">Replay to a target</h4>

            <div className="flex flex-col gap-1">
              <label htmlFor="replay-target" className="text-xs font-medium">
                Target URL (public HTTP/HTTPS only)
              </label>
              <input
                id="replay-target"
                type="url"
                value={targetUrl}
                onChange={event => setTargetUrl(event.target.value)}
                placeholder="https://staging.example.com/webhooks/stripe"
                className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring focus:outline-none"
              />
              <p className="text-[11px] text-muted-foreground">
                Private, loopback, link-local, and metadata targets are blocked;
                redirects are not followed.
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="replay-body" className="text-xs font-medium">
                Payload copy (editable)
              </label>
              <textarea
                id="replay-body"
                value={replayBody}
                onChange={event => setReplayBody(event.target.value)}
                rows={5}
                spellCheck={false}
                className="resize-y rounded-md border border-border bg-background px-3 py-2 font-mono text-[11px] leading-5 text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={event => setConfirmed(event.target.checked)}
                className="size-4 accent-[hsl(var(--primary))]"
              />
              I confirm this replay against the target above.
            </label>

            <button
              type="button"
              onClick={() => void runReplay()}
              disabled={
                replayPhase === "running" ||
                !confirmed ||
                targetUrl.trim().length === 0
              }
              className="inline-flex items-center justify-center gap-2 self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
            >
              {replayPhase === "running" ? "Replaying…" : "Replay delivery"}
            </button>

            {replayError && (
              <div
                role="alert"
                className="rounded-md border border-red-600/70 bg-red-50 p-2 text-xs text-red-800 dark:border-red-400/70 dark:bg-red-950/40 dark:text-red-200"
              >
                {replayError}
              </div>
            )}
          </div>

          {/* ── Comparison ────────────────────────────────── */}
          {replayResult && (
            <section
              aria-labelledby="comparison-heading"
              className="flex flex-col gap-2"
            >
              <h4 id="comparison-heading" className="text-sm font-medium">
                Response comparison
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <ResponseCard
                  title="Original (listener → provider)"
                  status={replayResult.original.status}
                  statusText={replayResult.original.statusText}
                  latencyMs={replayResult.original.latencyMs}
                  headers={{
                    "content-type": replayResult.original.contentType ?? "",
                  }}
                  body={replayResult.original.body}
                />
                <ResponseCard
                  title={`Replay → ${replayResult.replay.targetUrl}`}
                  status={replayResult.replay.status}
                  statusText={replayResult.replay.statusText}
                  latencyMs={replayResult.replay.latencyMs}
                  headers={replayResult.replay.headers}
                  body={replayResult.replay.body}
                  truncated={replayResult.replay.bodyTruncated}
                />
              </div>
              {replayResult.droppedHeaders.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  Not forwarded (redacted or hop-by-hop):{" "}
                  {replayResult.droppedHeaders.join(", ")}
                </p>
              )}
            </section>
          )}
        </section>
      )}

      {/* ── Limits ─────────────────────────────────────────── */}
      <section aria-labelledby="limits-heading" className="flex flex-col gap-2">
        <h3 id="limits-heading" className="text-sm font-semibold">
          Limits &amp; data lifecycle
        </h3>
        <ul className="grid grid-cols-1 gap-1 rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground sm:grid-cols-2">
          <li>Listener TTL: {WEBHOOK_LIMITS.listenerTtlMs / 60_000} minutes</li>
          <li>Retention: until expiry or manual deletion — no archive</li>
          <li>
            Capture limit: {WEBHOOK_LIMITS.maxBodyBytes / 1024} KB per delivery
          </li>
          <li>
            Replay timeout: {WEBHOOK_LIMITS.replayTimeoutMs / 1000}s · response
            cap: {WEBHOOK_LIMITS.maxReplayResponseBytes / 1024} KB
          </li>
          <li>Unguessable listener IDs · TLS only (http/https targets)</li>
          <li>No analytics ever include request bodies</li>
        </ul>
      </section>
    </div>
  );
}

function ResponseCard({
  title,
  status,
  statusText,
  latencyMs,
  headers,
  body,
  truncated = false,
}: {
  title: string;
  status: number;
  statusText: string;
  latencyMs: number;
  headers: Record<string, string>;
  body: string;
  truncated?: boolean;
}) {
  const ok = status >= 200 && status < 400;

  return (
    <div className="flex flex-col gap-2 rounded-md border border-dashed border-border p-3">
      <span className="truncate text-xs font-medium text-muted-foreground">
        {title}
      </span>
      <span
        className={`font-mono text-sm font-semibold ${ok ? "text-green-600 dark:text-green-400" : "text-red-700 dark:text-red-300"}`}
      >
        {status} {statusText}
        <span className="ml-2 text-xs font-normal text-muted-foreground">
          {latencyMs} ms
        </span>
      </span>
      <dl className="font-mono text-[11px] leading-5">
        {Object.entries(headers)
          .filter(([, value]) => value !== "")
          .map(([name, value]) => (
            <div key={name} className="flex gap-2">
              <dt className="shrink-0 text-muted-foreground">{name}:</dt>
              <dd className="break-all">{value}</dd>
            </div>
          ))}
      </dl>
      <pre className="max-h-40 overflow-auto rounded bg-muted/40 p-2 font-mono text-[11px] leading-5 break-all whitespace-pre-wrap">
        {body || "(empty body)"}
        {truncated ? "\n… [truncated]" : ""}
      </pre>
    </div>
  );
}
