/**
 * Search for Agents: `/.well-known/search` backed by Cloudflare AI Search.
 *
 * Cloudflare crawls and indexes francoc.dev; this module forwards an agent's
 * query to the instance's public endpoint and returns the retrieved passages
 * as Markdown, matching the shape of Cloudflare's own Search for Agents
 * endpoint. The site stays on Vercel without the Cloudflare proxy, so the
 * endpoint is served from here instead of Cloudflare's edge.
 */

import { SITE } from "./config";

/** Public, unauthenticated AI Search endpoint. Override with AI_SEARCH_ENDPOINT. */
export const DEFAULT_AI_SEARCH_ENDPOINT =
  "https://c79bb479-7adc-47b7-afac-ec7a5c66be4f.search.ai.cloudflare.com";

export const AGENT_SEARCH_LIMITS = {
  queryMinChars: 2,
  queryMaxChars: 500,
  requestMaxBytes: 4 * 1024,
  upstreamTimeoutMs: 8_000,
  maxResults: 10,
  maxExcerptChars: 1_500,
} as const;

/** Own bucket so agent traffic never starves the chat, labs or site search. */
export const AGENT_SEARCH_RATE_LIMIT = {
  prefix: "agent-search",
  maxRequests: 30,
  windowMs: 60 * 1000,
} as const;

export const AGENT_SEARCH_DOCS =
  "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/";

export const AGENT_SEARCH_INSTRUCTIONS =
  "Use this search API to find relevant content across this site with keywords or natural-language queries instead of crawling individual pages. Results are returned as Markdown.";

export function agentSearchEndpointTemplate(): string {
  return `${SITE.url}/.well-known/search?q={query}`;
}

export class AgentSearchError extends Error {
  readonly status: number;
  readonly headers: Record<string, string>;

  constructor(
    status: number,
    message: string,
    headers: Record<string, string> = {}
  ) {
    super(message);
    this.name = "AgentSearchError";
    this.status = status;
    this.headers = headers;
  }
}

export interface AgentSearchResult {
  url: string;
  title?: string;
  score?: number;
  text: string;
}

function validateQuery(raw: unknown): string {
  if (typeof raw !== "string") {
    throw new AgentSearchError(400, "Missing query. Use ?q=<query>.");
  }
  const query = raw.replace(/\s+/g, " ").trim();
  if (query.length < AGENT_SEARCH_LIMITS.queryMinChars) {
    throw new AgentSearchError(400, "Missing query. Use ?q=<query>.");
  }
  if (query.length > AGENT_SEARCH_LIMITS.queryMaxChars) {
    throw new AgentSearchError(
      400,
      `Keep the query under ${AGENT_SEARCH_LIMITS.queryMaxChars} characters.`
    );
  }
  return query;
}

async function readBoundedText(request: Request): Promise<string> {
  const max = AGENT_SEARCH_LIMITS.requestMaxBytes;
  const declared = request.headers.get("content-length");
  if (
    declared !== null &&
    (!/^\d+$/.test(declared) || Number(declared) > max)
  ) {
    throw new AgentSearchError(413, `Request body exceeds ${max} bytes.`);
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
      if (total > max) {
        await reader.cancel();
        throw new AgentSearchError(413, `Request body exceeds ${max} bytes.`);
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
  return new TextDecoder().decode(bytes);
}

/**
 * Read the query from `GET ?q=` or an HTTP `QUERY` request (RFC 10008) whose
 * body is plain text or JSON `{"q": "..."}`.
 */
export async function readAgentQuery(request: Request): Promise<string> {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") {
    return validateQuery(new URL(request.url).searchParams.get("q"));
  }
  if (method !== "QUERY") {
    throw new AgentSearchError(405, "Use GET ?q=<query> or QUERY.", {
      Allow: "GET, HEAD, QUERY",
    });
  }

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  const body = await readBoundedText(request);
  if (contentType.includes("application/json")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new AgentSearchError(400, "Request body is not valid JSON.");
    }
    const q =
      parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>).q
        : undefined;
    return validateQuery(q);
  }
  if (contentType === "" || contentType.includes("text/plain")) {
    return validateQuery(body);
  }
  throw new AgentSearchError(
    415,
    'Send the query as text/plain or application/json {"q": "..."}.'
  );
}

/** Turn an AI Search item key into a canonical francoc.dev URL. */
export function itemUrl(key: string): string {
  const trimmed = key.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const host = new URL(SITE.url).host;
  const path = trimmed.startsWith(host) ? trimmed.slice(host.length) : trimmed;
  return new URL(path.startsWith("/") ? path : `/${path}`, SITE.url).href;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/**
 * Pull the retrieved chunks out of an AI Search `/search` response. Accepts
 * the REST envelope (`{ result: { chunks } }`) and a bare `{ chunks }` or
 * `{ data }` body, since the public endpoint documents only "REST format".
 */
export function parseSearchResponse(payload: unknown): AgentSearchResult[] {
  const root = asRecord(payload);
  const result = asRecord(root?.result) ?? root;
  const chunks = result?.chunks ?? result?.data ?? [];
  if (!Array.isArray(chunks)) return [];

  const results: AgentSearchResult[] = [];
  for (const raw of chunks) {
    const chunk = asRecord(raw);
    if (!chunk) continue;
    const item = asRecord(chunk.item);
    const metadata = asRecord(item?.metadata) ?? asRecord(chunk.attributes);
    const key =
      (typeof item?.key === "string" && item.key) ||
      (typeof chunk.filename === "string" && chunk.filename) ||
      (typeof metadata?.url === "string" && metadata.url) ||
      "";
    const textValue = chunk.text ?? chunk.content;
    const text = Array.isArray(textValue)
      ? textValue
          .map(part => asRecord(part)?.text)
          .filter((part): part is string => typeof part === "string")
          .join("\n")
      : typeof textValue === "string"
        ? textValue
        : "";
    if (!key || !text.trim()) continue;
    results.push({
      url: itemUrl(key),
      title:
        typeof metadata?.title === "string"
          ? decodeEntities(metadata.title)
          : undefined,
      score: typeof chunk.score === "number" ? chunk.score : undefined,
      text: text.trim(),
    });
  }
  return results.slice(0, AGENT_SEARCH_LIMITS.maxResults);
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

/** Page titles come from the HTML <title> and keep its entities. */
function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, match => ENTITIES[match]);
}

function excerpt(text: string): string {
  const max = AGENT_SEARCH_LIMITS.maxExcerptChars;
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** Render results as Markdown: a heading per result with URL and score. */
export function formatAgentResults(
  query: string,
  results: AgentSearchResult[]
): string {
  const header = `# Search results for "${query.replace(/"/g, '\\"')}"\n\nSource: ${SITE.url}. Retrieved passages, not a generated answer.`;
  if (results.length === 0) {
    return `${header}\n\nNo results. Try other keywords, or read ${SITE.url}/llms.txt for an index of the site.\n`;
  }
  const sections = results.map((result, index) => {
    const score =
      result.score === undefined ? "" : ` (score ${result.score.toFixed(3)})`;
    const title = result.title ? `\n\n**${result.title}**` : "";
    return `## ${index + 1}. ${result.url}${score}${title}\n\n${excerpt(result.text)}`;
  });
  return `${header}\n\n${sections.join("\n\n")}\n`;
}

export function aiSearchEndpoint(): string {
  return (process.env.AI_SEARCH_ENDPOINT || DEFAULT_AI_SEARCH_ENDPOINT).replace(
    /\/+$/,
    ""
  );
}

/** Query the AI Search public endpoint and return parsed results. */
export async function searchSite(
  query: string,
  fetchImpl: typeof fetch = fetch
): Promise<AgentSearchResult[]> {
  let response: Response;
  try {
    response = await fetchImpl(`${aiSearchEndpoint()}/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: query }],
      }),
      signal: AbortSignal.timeout(AGENT_SEARCH_LIMITS.upstreamTimeoutMs),
    });
  } catch {
    throw new AgentSearchError(504, "Search backend did not respond in time.");
  }
  if (!response.ok) {
    throw new AgentSearchError(502, "Search backend returned an error.");
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AgentSearchError(502, "Search backend returned invalid JSON.");
  }
  return parseSearchResponse(payload);
}
