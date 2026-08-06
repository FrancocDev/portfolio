let cache: { views: Record<string, number>; updatedAt: number } | null = null;
let inflight: Promise<Record<string, number>> | null = null;

const TTL_MS = 60_000;

export async function getArticleViews(): Promise<Record<string, number>> {
  const now = Date.now();
  if (cache && now - cache.updatedAt < TTL_MS) return cache.views;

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
