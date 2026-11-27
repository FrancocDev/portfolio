import type { APIRoute } from "astro";
import { getSearchIndex } from "@/lib/search/index.server";

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await getSearchIndex()), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
