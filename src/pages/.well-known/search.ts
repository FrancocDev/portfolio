import type { APIRoute } from "astro";
import {
  AGENT_SEARCH_RATE_LIMIT,
  AgentSearchError,
  formatAgentResults,
  readAgentQuery,
  searchSite,
} from "@/lib/agent-search";
import { getClientIp } from "@/lib/labs/http";
import { checkRateLimit } from "@/lib/rate-limit";

export const prerender = false;

function markdown(
  body: string,
  status: number,
  headers: Record<string, string> = {}
): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      ...headers,
    },
  });
}

/**
 * Search for Agents endpoint. Accepts `GET ?q=` and HTTP `QUERY` (plain text
 * or JSON `{"q": "..."}`), returns retrieved passages as Markdown.
 */
export const ALL: APIRoute = async ({ request, clientAddress }) => {
  try {
    const query = await readAgentQuery(request);

    const { prefix, ...limitConfig } = AGENT_SEARCH_RATE_LIMIT;
    const limit = await checkRateLimit(
      getClientIp(request, clientAddress),
      prefix,
      limitConfig
    );
    if (limit.limited) {
      throw new AgentSearchError(429, "Too many requests. Slow down.", {
        "Retry-After": String(
          Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))
        ),
      });
    }

    const results = await searchSite(query);
    const cacheable = request.method === "GET" || request.method === "HEAD";
    return markdown(formatAgentResults(query, results), 200, {
      "Cache-Control": cacheable
        ? "public, max-age=300, s-maxage=3600"
        : "no-store",
    });
  } catch (error) {
    if (error instanceof AgentSearchError) {
      return markdown(`# Error\n\n${error.message}\n`, error.status, {
        "Cache-Control": "no-store",
        ...error.headers,
      });
    }
    return markdown("# Error\n\nSearch failed.\n", 500, {
      "Cache-Control": "no-store",
    });
  }
};
