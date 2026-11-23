import type { APIRoute } from "astro";
import { z } from "zod";
import { createJevRoute } from "@/lib/labs/route";
import {
  SEARCH_LIMITS,
  SEARCH_RATE_LIMIT,
  semanticSearch,
} from "@/lib/search/semantic.server";

export const prerender = false;

const schema = z.object({
  query: z
    .string()
    .trim()
    .min(SEARCH_LIMITS.queryMinChars, "Type a longer search.")
    .max(
      SEARCH_LIMITS.queryMaxChars,
      `Keep the search under ${SEARCH_LIMITS.queryMaxChars} characters.`
    ),
});

/** Semantic site search for the command palette, powered by Jev. */
export const POST: APIRoute = createJevRoute({
  schema,
  rateLimit: SEARCH_RATE_LIMIT,
  evaluate: ({ query }) => semanticSearch(query),
});
