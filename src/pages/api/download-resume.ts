import type { APIRoute } from "astro";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

export const prerender = false;

const MAX_DOWNLOADS = 3;
const WINDOW_MS = 60 * 60 * 1000;
const RESUME_PATH = join(process.cwd(), "public", "franco-carrara-resume.pdf");

type RateLimitEntry = { timestamps: number[] };
const rateLimits = new Map<string, RateLimitEntry>();

function getClientIp(request: Request, fallback: string | undefined): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return fallback ?? "unknown";
}

function cleanupEntry(entry: RateLimitEntry, now: number): RateLimitEntry {
  const recent = entry.timestamps.filter((t) => now - t < WINDOW_MS);
  return { timestamps: recent };
}

function isRateLimited(ip: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateLimits.get(ip) ?? { timestamps: [] };
  const cleaned = cleanupEntry(existing, now);
  if (cleaned.timestamps.length === 0) {
    rateLimits.delete(ip);
  } else {
    rateLimits.set(ip, cleaned);
  }

  if (cleaned.timestamps.length >= MAX_DOWNLOADS) {
    const oldest = cleaned.timestamps[0];
    const retryAfterSec = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    return { limited: true, retryAfterSec };
  }
  return { limited: false, retryAfterSec: 0 };
}

function recordDownload(ip: string): void {
  const now = Date.now();
  const existing = rateLimits.get(ip) ?? { timestamps: [] };
  const cleaned = cleanupEntry(existing, now);
  cleaned.timestamps.push(now);
  rateLimits.set(ip, cleaned);
}

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);

  const { limited, retryAfterSec } = isRateLimited(ip);
  if (limited) {
    return new Response(
      JSON.stringify({
        error: "Too many downloads. Please wait before trying again.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(retryAfterSec),
        },
      }
    );
  }

  let exists = true;
  try {
    await stat(RESUME_PATH);
  } catch {
    exists = false;
  }
  if (!exists) {
    return new Response(JSON.stringify({ error: "Resume not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  let buffer: Buffer;
  try {
    buffer = await readFile(RESUME_PATH);
  } catch {
    return new Response(JSON.stringify({ error: "Resume not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  recordDownload(ip);

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Franco Carrara - Resume.pdf"',
      "Cache-Control": "no-store",
    },
  });
};
