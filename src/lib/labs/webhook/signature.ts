/**
 * Stripe webhook signature validation, evaluated in the browser with Web
 * Crypto so the endpoint secret never reaches the server.
 *
 * Format: `t=<unix>,v1=<hex>[,v1=<hex>...]` where each v1 is the HMAC-SHA256
 * of `<timestamp>.<rawPayload>` keyed with the endpoint secret.
 */

export type StripeSignatureStatus =
  | "valid"
  | "missing_secret"
  | "missing_header"
  | "malformed"
  | "stale"
  | "mismatch";

export interface StripeSignatureCheck {
  status: StripeSignatureStatus;
  /** Actionable, human-readable outcome. */
  message: string;
  /** Whether the payload can be considered verified. */
  verified: boolean;
  timestamp?: number;
  ageSeconds?: number;
  candidateCount?: number;
}

export const STRIPE_TOLERANCE_SECONDS = 300;

const encoder = new TextEncoder();

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function parseHeader(header: string): { timestamp?: number; signatures: string[] } {
  const parts = header.split(",").map(part => part.trim());
  let timestamp: number | undefined;
  const signatures: string[] = [];

  for (const part of parts) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator);
    const value = part.slice(separator + 1);
    if (key === "t") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) timestamp = parsed;
    } else if (key === "v1" && /^[0-9a-f]{64}$/i.test(value)) {
      signatures.push(value.toLowerCase());
    }
  }

  return { timestamp, signatures };
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

export interface ValidateStripeSignatureInput {
  /** Raw request body exactly as received. */
  payload: string;
  /** Value of the `stripe-signature` header. */
  header: string | null | undefined;
  /** Endpoint secret (e.g. `whsec_…`), kept in browser memory only. */
  secret: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}

export async function validateStripeSignature(
  input: ValidateStripeSignatureInput
): Promise<StripeSignatureCheck> {
  const secret = input.secret.trim();
  if (!secret) {
    return {
      status: "missing_secret",
      verified: false,
      message:
        "Enter your Stripe endpoint secret (whsec_…) to validate this delivery. The secret stays in this browser tab and is never sent to the server.",
    };
  }

  const header = input.header?.trim();
  if (!header) {
    return {
      status: "missing_header",
      verified: false,
      message:
        "This delivery has no `stripe-signature` header, so Stripe validation cannot be claimed for it.",
    };
  }

  const { timestamp, signatures } = parseHeader(header);
  if (timestamp === undefined || signatures.length === 0) {
    return {
      status: "malformed",
      verified: false,
      message:
        "The `stripe-signature` header is malformed: expected `t=<unix>,v1=<hex>`.",
    };
  }

  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ageSeconds = now - timestamp;
  const tolerance = input.toleranceSeconds ?? STRIPE_TOLERANCE_SECONDS;

  const computed = await hmacSha256Hex(secret, `${timestamp}.${input.payload}`);
  const matched = signatures.some(signature =>
    timingSafeEqualHex(signature, computed)
  );

  if (!matched) {
    return {
      status: "mismatch",
      verified: false,
      timestamp,
      ageSeconds,
      candidateCount: signatures.length,
      message:
        "Signature does not match. The payload was modified after signing, or the endpoint secret is wrong.",
    };
  }

  if (Math.abs(ageSeconds) > tolerance) {
    return {
      status: "stale",
      verified: false,
      timestamp,
      ageSeconds,
      candidateCount: signatures.length,
      message: `Signature is valid but the timestamp is ${Math.abs(ageSeconds)}s outside the ${tolerance}s replay window.`,
    };
  }

  return {
    status: "valid",
    verified: true,
    timestamp,
    ageSeconds,
    candidateCount: signatures.length,
    message: `Signature verified. Timestamp is ${ageSeconds}s old, inside the ${tolerance}s window.`,
  };
}
