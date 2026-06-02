import type { APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const prerender = false;

const RESUME_PATH = join(process.cwd(), "public", "franco-carrara-resume.pdf");

export const GET: APIRoute = async () => {
  let buffer: Buffer;
  try {
    buffer = await readFile(RESUME_PATH);
  } catch {
    return new Response(JSON.stringify({ error: "Resume not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Franco Carrara - Resume.pdf"',
    },
  });
};
