import { choice } from "@typesafe-ai/sdk";
import { runJev } from "@/lib/labs/jev";
import {
  buildSemanticCriteria,
  normalizeQuery,
  rankSemanticMatches,
  type SemanticMatch,
} from "./core";
import { getSearchIndex } from "./index.server";

export const SEARCH_LIMITS = {
  queryMinChars: 3,
  queryMaxChars: 200,
} as const;

/** Separate bucket from the Labs so searching never blocks a lab demo. */
export const SEARCH_RATE_LIMIT = {
  prefix: "search",
  maxRequests: 20,
  windowMs: 60 * 1000,
} as const;

const CACHE_MAX_ENTRIES = 200;
const cache = new Map<string, SemanticMatch[]>();

export interface SemanticSearchResult {
  matches: SemanticMatch[];
  cached: boolean;
}

/**
 * Rank the site's content for a natural-language query with one Jev choice
 * question (one label per item). Results are cached per normalized query for
 * the lifetime of the serverless instance.
 */
export async function semanticSearch(query: string): Promise<{
  result: SemanticSearchResult;
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}> {
  const key = normalizeQuery(query);
  const hit = cache.get(key);
  if (hit) {
    return {
      result: { matches: hit, cached: true },
      model: "cache",
      usage: { input_tokens: 0, output_tokens: 0 },
    };
  }

  const items = await getSearchIndex();
  const { result } = await runJev({
    state: { visitor_query: query },
    questions: {
      destination: choice(
        "A visitor typed this search on Franco Carrara's developer portfolio. Which page or section best answers it?",
        buildSemanticCriteria(items)
      ),
    },
  });

  const matches = rankSemanticMatches(
    result.answers.destination.probabilities as Record<string, number>,
    items
  );

  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, matches);

  return {
    result: { matches, cached: false },
    model: result.model,
    usage: result.usage,
  };
}
