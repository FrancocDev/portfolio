import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_BASE = "https://umami.francoc.dev";
const SHARE_SLUG = "QPthOGrpFqqAalSV";
const CACHE_CONTROL =
  "public, max-age=60, s-maxage=60, stale-while-revalidate=31536000";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}

export const GET: APIRoute = async () => {
  try {
    // Get share token (public, no auth)
    const shareRes = await fetch(`${UMAMI_BASE}/api/share/${SHARE_SLUG}`);
    if (!shareRes.ok) return json({ views: {} });

    const shareData = (await shareRes.json()) as {
      token?: string;
      websiteId?: string;
    };
    if (!shareData.token || !shareData.websiteId) return json({ views: {} });

    // Fetch expanded metrics using share headers.
    // `/metrics/expanded` returns per-path `pageviews`, `visitors`, and `visits`.
    // The plain `/metrics` endpoint counts `count(distinct session_id)` (visitors),
    // not pageviews, so we use the expanded variant to display real views.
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
      if (!rangeRes.ok) return json({ views: {} });

      const range = (await rangeRes.json()) as { endDate?: string };
      const endDate = range.endDate ? new Date(range.endDate).getTime() : NaN;
      if (!Number.isFinite(endDate)) return json({ views: {} });

      metricsRes = await fetchMetrics(endDate - 60_000);
    }

    if (!metricsRes.ok) return json({ views: {} });

    const payload = (await metricsRes.json()) as unknown;
    if (!Array.isArray(payload)) return json({ views: {} });

    const views: Record<string, number> = {};
    for (const metric of payload) {
      if (
        typeof metric === "object" &&
        metric !== null &&
        "name" in metric &&
        typeof metric.name === "string" &&
        metric.name.startsWith("/articles/")
      ) {
        // Umami returns pageviews as a number in docs but as a numeric
        // string in practice on this instance; accept both.
        const raw = (metric as { pageviews?: unknown }).pageviews;
        const pageviews = typeof raw === "number" ? raw : Number(raw);
        if (Number.isFinite(pageviews) && pageviews >= 0) {
          views[metric.name] = pageviews;
        }
      }
    }

    return json({ views, updatedAt: new Date().toISOString() });
  } catch {
    return json({ views: {} });
  }
};
