let cache: { views: Record<string, number>; updatedAt: number } | null = null;
let inflight: Promise<Record<string, number>> | null = null;

const FRESH_TTL_MS = 60_000;
const STALE_TTL_MS = 86_400_000;

export async function getArticleViews(): Promise<Record<string, number>> {
  const now = Date.now();
  const age = cache ? now - cache.updatedAt : Number.POSITIVE_INFINITY;

  if (cache && age < FRESH_TTL_MS) return cache.views;

  if (cache && age < STALE_TTL_MS) {
    void refreshViews();
    return cache.views;
  }

  return refreshViews();
}

function refreshViews(): Promise<Record<string, number>> {
  if (!inflight) {
    inflight = (async () => {
      const views = await fetchFromCdn();
      cache = { views, updatedAt: Date.now() };
      return views;
    })().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

async function fetchFromCdn(): Promise<Record<string, number>> {
  const site = import.meta.env.SITE ?? "";
  try {
    const response = await fetch(`${site}/api/umami-views`);
    if (!response.ok) return {};
    const payload = (await response.json()) as {
      views?: Record<string, number>;
    };
    return payload.views ?? {};
  } catch {
    return {};
  }
}
