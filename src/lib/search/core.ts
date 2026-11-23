/**
 * Site search primitives shared by the build-time index, the semantic search
 * endpoint and the command palette. Dependency-free so it can ship to the
 * client and be unit tested without Astro.
 */

export type SearchKind =
  | "section"
  | "page"
  | "article"
  | "project"
  | "lab"
  | "certification";

export interface SearchItem {
  /** Stable key, also used as the Jev choice label: `<kind>_<slug>`. */
  id: string;
  kind: SearchKind;
  title: string;
  description: string;
  href: string;
  keywords: string[];
}

/** Home sections always rank first, then pages, then content. */
export const SEARCH_KIND_PRIORITY: Record<SearchKind, number> = {
  section: 0,
  page: 1,
  article: 2,
  project: 3,
  lab: 4,
  certification: 5,
};

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  section: "Sections",
  page: "Pages",
  article: "Articles",
  project: "Projects",
  lab: "Labs",
  certification: "Certifications",
};

export function searchItemId(kind: SearchKind, slug: string): string {
  const safe = slug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${kind}_${safe}`;
}

export function normalizeQuery(query: string): string {
  return query
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(query: string): string[] {
  return normalizeQuery(query)
    .split(" ")
    .filter(token => token.length > 0);
}

/**
 * Score one item against a query. Every token must match somewhere; title
 * matches weigh more than keywords, which weigh more than the description.
 * Returns 0 when the item does not match.
 */
export function scoreSearchItem(item: SearchItem, query: string): number {
  const tokens = tokenize(query);
  if (tokens.length === 0) return 1;

  const title = normalizeQuery(item.title);
  const keywords = normalizeQuery(item.keywords.join(" "));
  const description = normalizeQuery(item.description);

  let score = 0;
  for (const token of tokens) {
    if (title.startsWith(token)) score += 6;
    else if (title.split(" ").some(word => word.startsWith(token))) score += 4;
    else if (title.includes(token)) score += 3;
    else if (keywords.includes(token)) score += 2;
    else if (description.includes(token)) score += 1;
    else return 0;
  }
  return score;
}

function byPriority(a: SearchItem, b: SearchItem): number {
  return SEARCH_KIND_PRIORITY[a.kind] - SEARCH_KIND_PRIORITY[b.kind];
}

/**
 * Looser score for natural-language queries: each meaningful word (4+ letters)
 * that matches adds to the score, instead of requiring every word to match.
 */
function scoreAnyToken(item: SearchItem, query: string): number {
  return tokenize(query)
    .filter(token => token.length >= 4)
    .reduce((total, token) => total + scoreSearchItem(item, token), 0);
}

/**
 * Local (instant) search: matching items, sections first, best match first.
 * When no item matches every word, falls back to matching any meaningful word
 * so questions like "did you build payments" still surface something.
 */
export function searchLocally(
  items: readonly SearchItem[],
  query: string
): SearchItem[] {
  const strict = rankLocally(items, query, scoreSearchItem);
  if (strict.length > 0 || tokenize(query).length < 2) return strict;
  return rankLocally(items, query, scoreAnyToken);
}

function rankLocally(
  items: readonly SearchItem[],
  query: string,
  score: (item: SearchItem, query: string) => number
): SearchItem[] {
  return items
    .map((item, index) => ({ item, index, score: score(item, query) }))
    .filter(entry => entry.score > 0)
    .sort(
      (a, b) =>
        byPriority(a.item, b.item) || b.score - a.score || a.index - b.index
    )
    .map(entry => entry.item);
}

/** Whether a query reads like natural language and deserves a semantic pass. */
export function isSemanticQuery(query: string): boolean {
  const normalized = normalizeQuery(query);
  return normalized.length >= 8 && normalized.split(" ").length >= 2;
}

export const SEMANTIC_NONE_LABEL = "none";

/** Jev choice criteria: one label per item plus an explicit "no match". */
export function buildSemanticCriteria(
  items: readonly SearchItem[]
): Record<string, string> {
  const criteria: Record<string, string> = {};
  for (const item of items) {
    criteria[item.id] =
      `${SEARCH_KIND_LABEL[item.kind].replace(/s$/, "")}: ${item.title}. ${item.description}`.slice(
        0,
        400
      );
  }
  criteria[SEMANTIC_NONE_LABEL] =
    "Nothing on Franco Carrara's portfolio is related to the query.";
  return criteria;
}

export interface SemanticMatch {
  id: string;
  probability: number;
}

/**
 * Turn Jev probabilities into ranked matches: drop the "none" label and weak
 * candidates, keep the strongest few, then order sections first like the
 * local search does.
 */
export function rankSemanticMatches(
  probabilities: Record<string, number>,
  items: readonly SearchItem[],
  options: { minProbability?: number; limit?: number } = {}
): SemanticMatch[] {
  const { minProbability = 0.1, limit = 5 } = options;
  const byId = new Map(items.map(item => [item.id, item]));

  const noneProbability = probabilities[SEMANTIC_NONE_LABEL] ?? 0;

  return Object.entries(probabilities)
    .filter(([id, probability]) => {
      if (id === SEMANTIC_NONE_LABEL || !byId.has(id)) return false;
      return probability >= minProbability && probability > noneProbability / 2;
    })
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([id, probability]) => ({ id, probability }))
    .sort(
      (a, b) =>
        byPriority(byId.get(a.id)!, byId.get(b.id)!) ||
        b.probability - a.probability
    );
}
