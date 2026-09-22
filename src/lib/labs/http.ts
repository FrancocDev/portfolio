/** Server-only HTTP helpers shared by the Labs API routes. */

export class LabHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly headers: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    headers?: Record<string, string>
  ) {
    super(message);
    this.name = "LabHttpError";
    this.status = status;
    this.code = code;
    this.headers = headers ?? {};
  }
}

export function jsonResponse(
  body: unknown,
  init?: ResponseInit & { headers?: Record<string, string> }
): Response {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...init?.headers,
    },
  });
}

/**
 * Read and parse a JSON request body with a hard byte cap. Rejects oversized
 * payloads before parsing so a huge body never reaches application logic.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new LabHttpError(
      415,
      "invalid_input",
      "Content-Type must be application/json."
    );
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new LabHttpError(
      413,
      "payload_too_large",
      `Request body exceeds the ${maxBytes} byte limit.`
    );
  }

  const raw = await readBoundedBody(request, maxBytes);

  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new LabHttpError(
      400,
      "invalid_input",
      "Request body is not valid JSON."
    );
  }
}

/** Consume a request stream without ever buffering more than maxBytes. */
export async function readBoundedBody(
  request: Request,
  maxBytes: number
): Promise<string> {
  const declared = request.headers.get("content-length");
  if (
    declared !== null &&
    (!/^\d+$/.test(declared) || Number(declared) > maxBytes)
  ) {
    throw new LabHttpError(
      413,
      "payload_too_large",
      `Request body exceeds the ${maxBytes} byte limit.`
    );
  }

  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new LabHttpError(
          413,
          "payload_too_large",
          `Request body exceeds the ${maxBytes} byte limit.`
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

/** Extract the client IP the same way the chat route does. */
export function getClientIp(
  request: Request,
  fallback: string | undefined
): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return fallback ?? "unknown";
}

export function rateLimitResponse(retryAfterMs: number): Response {
  return jsonResponse(
    {
      ok: false,
      error: {
        code: "rate_limited",
        message: "Too many requests. Please wait a moment before trying again.",
      },
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, Math.ceil(retryAfterMs / 1000))),
      },
    }
  );
}
