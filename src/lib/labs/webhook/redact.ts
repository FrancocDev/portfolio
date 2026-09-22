/**
 * Capture-time redaction and truncation for webhook deliveries.
 * Pure module: runs on the server and can be reused by the browser.
 */

import { WEBHOOK_LIMITS } from "./config";

/** Request headers whose values are never stored or displayed in clear text. */
const REDACTED_HEADERS = new Set([
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-apikey",
  "api-key",
  "x-auth-token",
  "x-access-token",
  "x-amz-security-token",
  "x-goog-api-key",
  "x-goog-apikey",
  "x-private-token",
]);

const SENSITIVE_NAME =
  /authorization|(?:^|[-_])auth(?:$|[-_])|token|secret|password|passwd|api[-_]?key|access[-_]?key|private[-_]?key|signature|(?:^|[-_])sig(?:$|[-_])|jwt|credential|session|cookie|(?:^|[-_])key(?:$|[-_])/i;

/** Headers that must never be forwarded back out on a replay. */
const HOP_BY_HOP_HEADERS = new Set([
  "host",
  "content-length",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "te",
  "trailer",
  "upgrade",
  "expect",
  "accept-encoding",
]);

const encoder = new TextEncoder();

export function byteLength(text: string): number {
  return encoder.encode(text).length;
}

export function isRedactedHeader(name: string): boolean {
  // Stripe's signed digest is required by the local verification feature; it
  // is not the endpoint secret, which the user enters separately.
  if (name.toLowerCase() === "stripe-signature") return false;
  return REDACTED_HEADERS.has(name.toLowerCase()) || SENSITIVE_NAME.test(name);
}

/** Remove common credentials from persisted payloads, including non-JSON text. */
export function redactSensitiveText(text: string): string {
  try {
    const value: unknown = JSON.parse(text);
    const safe = redactJsonValue(value);
    return JSON.stringify(safe);
  } catch {
    return text
      .replace(
        /(["']?[A-Za-z0-9_.-]*(?:authorization|token|secret|password|api[-_]?key|signature|credential|cookie)[A-Za-z0-9_.-]*["']?\s*[:=]\s*)(["'][^"']*["']|[^\s&,;]+)/gi,
        "$1[redacted]"
      )
      .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [redacted]");
  }
}

function redactJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactJsonValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [
        key,
        SENSITIVE_NAME.test(key) ? "[redacted]" : redactJsonValue(nested),
      ])
    );
  }
  return value;
}

export function redactQuery(query: string): string {
  const params = new URLSearchParams(query);
  for (const key of params.keys()) {
    if (SENSITIVE_NAME.test(key)) params.set(key, "[redacted]");
  }
  return params.size ? `?${params.toString()}` : "";
}

export function isHopByHopHeader(name: string): boolean {
  return HOP_BY_HOP_HEADERS.has(name.toLowerCase());
}

/**
 * Copy request headers for storage with sensitive values redacted and the
 * total count/value size bounded.
 */
export function captureHeaders(
  headers: Headers,
  limits: { maxHeaders: number; maxValueBytes?: number } = {
    maxHeaders: WEBHOOK_LIMITS.maxCaptureHeaders,
  }
): Record<string, string> {
  const maxValueBytes = limits.maxValueBytes ?? 4_096;
  const captured: Record<string, string> = {};
  let count = 0;

  for (const [name, value] of headers) {
    if (count >= limits.maxHeaders) break;
    const safeName = name.toLowerCase();

    if (isRedactedHeader(safeName)) {
      captured[safeName] = "[redacted]";
    } else {
      let stored = value;
      if (byteLength(stored) > maxValueBytes) {
        stored = `${stored.slice(0, maxValueBytes)}… [truncated]`;
      }
      // Guard against control characters breaking display/round-trips.
      captured[safeName] = stored.replace(/[\r\n]+/g, " ");
    }
    count += 1;
  }

  return captured;
}

/** Truncate a body to the byte cap, reporting whether truncation happened. */
export function truncateBody(
  text: string,
  maxBytes: number = WEBHOOK_LIMITS.maxBodyBytes
): { body: string; bytes: number; truncated: boolean } {
  const bytes = byteLength(text);
  if (bytes <= maxBytes) return { body: text, bytes, truncated: false };

  const encoded = encoder.encode(text);
  const slice = encoded.slice(0, maxBytes);
  // Avoid splitting a multi-byte character: drop any incomplete trailing rune.
  let end = slice.length;
  while (end > 0 && (slice[end - 1] & 0xc0) === 0x80) end -= 1;
  if (end > 0 && (slice[end - 1] & 0x80) !== 0) end -= 1;

  const body = new TextDecoder().decode(slice.slice(0, Math.max(0, end)));
  return { body: `${body}… [truncated]`, bytes, truncated: true };
}

/** Filter user-supplied replay headers down to safe, forwardable entries. */
export function sanitizeReplayHeaders(
  headers: Record<string, string>,
  limits: { maxHeaders: number }
): { headers: Record<string, string>; dropped: string[] } {
  const sanitized: Record<string, string> = {};
  const dropped: string[] = [];

  for (const [rawName, rawValue] of Object.entries(headers)) {
    const name = rawName.trim();
    const value = String(rawValue);

    const nameOk = /^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(name);
    const valueOk = !/[\r\n]/.test(value);

    if (
      !nameOk ||
      !valueOk ||
      isHopByHopHeader(name) ||
      isRedactedHeader(name) ||
      Object.keys(sanitized).length >= limits.maxHeaders
    ) {
      dropped.push(name || "(invalid)");
      continue;
    }

    sanitized[name.toLowerCase()] = value;
  }

  return { headers: sanitized, dropped };
}
