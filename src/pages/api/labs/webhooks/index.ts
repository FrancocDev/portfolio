import type { APIRoute } from "astro";

export const prerender = false;

export const ALL: APIRoute = () =>
  Response.json(
    {
      ok: false,
      error: {
        code: "lab_retired",
        message: "The Webhook Replay Lab has been retired.",
      },
    },
    { status: 410 }
  );
