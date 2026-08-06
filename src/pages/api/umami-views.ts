import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_BASE = "https://umami.francoc.dev";
const SHARE_SLUG = "QPthOGrpFqqAalSV";
const CACHE_CONTROL =
  "public, max-age=600, s-maxage=600, stale-while-revalidate=600";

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
    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });

    const metricsRes = await fetch(
      `${UMAMI_BASE}/api/websites/${shareData.websiteId}/metrics/expanded?${query}`,
      {
        headers: {
          "x-umami-share-token": shareData.token,
          "x-umami-share-context": "1",
        },
      }
    );

    if (!metricsRes.ok) return json({ views: {} });

    const payload = (await metricsRes.json()) as unknown;
    if (!Array.isArray(payload)) return json({ views: {} });

    const views: Record<string, number> = {};
    for (const metric of payload) {
      if (
        typeof metric === "object" &&
        metric !== null &&
        "name" in metric &&
        "pageviews" in metric &&
        typeof metric.name === "string" &&
        metric.name.startsWith("/articles/") &&
        typeof metric.pageviews === "number"
      ) {
        views[metric.name] = metric.pageviews;
      }
    }

    return json({ views, updatedAt: new Date().toISOString() });
  } catch {
    return json({ views: {} });
  }
};
