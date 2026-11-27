import snapshot from "@/data/open-source/snapshot.json";
import {
  buildContributions,
  contributionsQuery,
  OPEN_SOURCE_CONFIG,
  type GithubPullSearchItem,
  type OpenSourceContribution,
} from "./core";

const FETCH_TIMEOUT_MS = 8_000;

/** How long the live list may be reused: Vercel CDN and warm functions. */
export const OPEN_SOURCE_TTL_SECONDS = 12 * 60 * 60;

export interface LiveContributions {
  contributions: OpenSourceContribution[];
  /** false when GitHub failed and the snapshot was used instead. */
  live: boolean;
}

let cached: { at: number; value: Promise<LiveContributions> } | null = null;

/**
 * Recent PRs (merged or open) to other people's repositories, from the public
 * GitHub search API. Set GITHUB_TOKEN (any read-only token) to avoid the low
 * unauthenticated rate limit. On any failure the committed snapshot is used.
 */
export function getOpenSourceContributions(): Promise<LiveContributions> {
  const now = Date.now();
  if (!cached || now - cached.at > OPEN_SOURCE_TTL_SECONDS * 1000) {
    cached = { at: now, value: load() };
  }
  return cached.value;
}

/** The committed snapshot only, for the static fallback rendered at build. */
export function getSnapshotContributions(): OpenSourceContribution[] {
  return buildContributions(
    snapshot.items as GithubPullSearchItem[],
    OPEN_SOURCE_CONFIG
  );
}

async function load(): Promise<LiveContributions> {
  const items = await fetchFromGithub();
  if (!items) {
    // Retry on the next request instead of keeping the snapshot for the TTL.
    cached = null;
    return { contributions: getSnapshotContributions(), live: false };
  }
  return {
    contributions: buildContributions(items, OPEN_SOURCE_CONFIG),
    live: true,
  };
}

async function fetchFromGithub(): Promise<GithubPullSearchItem[] | null> {
  const params = new URLSearchParams({
    q: contributionsQuery(OPEN_SOURCE_CONFIG.username),
    sort: "created",
    order: "desc",
    per_page: "100",
  });
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(
      `https://api.github.com/search/issues?${params}`,
      {
        headers,
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }
    );
    if (!response.ok) return null;
    const body = (await response.json()) as { items?: GithubPullSearchItem[] };
    return Array.isArray(body.items) ? body.items : null;
  } catch {
    return null;
  }
}
