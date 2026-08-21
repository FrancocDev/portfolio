const UMAMI_BASE = "https://umami.francoc.dev";
const SHARE_SLUG = "QPthOGrpFqqAalSV";

/**
 * Fetch per-path pageviews from the Umami share API.
 *
 * `/metrics/expanded` returns real pageviews per path, while the plain
 * `/metrics` endpoint counts distinct sessions. Umami returns pageviews
 * as a numeric string in practice, so both shapes are accepted.
 */
async function fetchFromUmami(): Promise<Record<string, number>> {
  try {
    const shareRes = await fetch(`${UMAMI_BASE}/api/share/${SHARE_SLUG}`);
    if (!shareRes.ok) return {};

    const shareData = (await shareRes.json()) as {
      token?: string;
      websiteId?: string;
    };
    if (!shareData.token || !shareData.websiteId) return {};

    const headers = {
      "x-umami-share-token": shareData.token,
      "x-umami-share-context": "1",
    };

    const fetchMetrics = (endAt: number) => {
      const query = new URLSearchParams({
        startAt: "0",
        endAt: String(endAt),
        type: "path",
        limit: "500",
      });
      return fetch(
        `${UMAMI_BASE}/api/websites/${shareData.websiteId}/metrics/expanded?${query}`,
        { headers }
      );
    };

    // Prefer the current timestamp so newly recorded views are included.
    // Some shared Umami links have a fixed endDate and reject a newer value;
    // only then fall back to the advertised range with a small safety margin.
    let metricsRes = await fetchMetrics(Date.now());
    if (!metricsRes.ok) {
      const rangeRes = await fetch(
        `${UMAMI_BASE}/api/websites/${shareData.websiteId}/daterange`,
        { headers }
      );
      if (!rangeRes.ok) return {};

      const range = (await rangeRes.json()) as { endDate?: string };
      const endDate = range.endDate ? new Date(range.endDate).getTime() : NaN;
      if (!Number.isFinite(endDate)) return {};

      metricsRes = await fetchMetrics(endDate - 60_000);
    }

    if (!metricsRes.ok) return {};

    const payload = (await metricsRes.json()) as unknown;
    if (!Array.isArray(payload)) return {};

    const views: Record<string, number> = {};
    for (const metric of payload) {
      if (
        typeof metric === "object" &&
        metric !== null &&
        "name" in metric &&
        typeof metric.name === "string" &&
        metric.name.startsWith("/articles/")
      ) {
        const raw = (metric as { pageviews?: unknown }).pageviews;
        const pageviews = typeof raw === "number" ? raw : Number(raw);
        if (Number.isFinite(pageviews) && pageviews >= 0) {
          views[metric.name] = pageviews;
        }
      }
    }

    return views;
  } catch {
    return {};
  }
}

let viewsPromise: Promise<Record<string, number>> | null = null;

export function getArticleViews(): Promise<Record<string, number>> {
  viewsPromise ??= fetchFromUmami();
  return viewsPromise;
}
