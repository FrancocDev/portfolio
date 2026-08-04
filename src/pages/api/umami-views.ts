import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_BASE = "https://umami.francoc.dev";
const SHARE_SLUG = "QPthOGrpFqqAalSV";
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}

export const GET: APIRoute = async ({ url }) => {
  const debug = new URL(url).searchParams.has("debug");

  try {
    // Get share token — no auth needed
    const shareUrl = `${UMAMI_BASE}/api/share/${SHARE_SLUG}`;
    const shareRes = await fetch(shareUrl);

    if (!shareRes.ok) {
      const body = await shareRes.text().catch(() => "");
      if (debug) return json({ error: "share_failed", status: shareRes.status, body: body.slice(0, 300) });
      return json({ views: {} });
    }

    const shareData = (await shareRes.json()) as {
      token?: string;
      websiteId?: string;
    };
    const { token, websiteId } = shareData;
    if (!token || !websiteId) {
      if (debug) return json({ error: "no_token_or_website", shareData });
      return json({ views: {} });
    }

    // Fetch metrics using share headers
    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });
    const metricsUrl = `${UMAMI_BASE}/api/websites/${websiteId}/metrics?${query}`;
    const metricsRes = await fetch(metricsUrl, {
      headers: {
        "x-umami-share-token": token,
        "x-umami-share-context": "1",
      },
    });

    if (!metricsRes.ok) {
      const body = await metricsRes.text().catch(() => "");
      if (debug) return json({ error: "metrics_failed", status: metricsRes.status, body: body.slice(0, 300) });
      return json({ views: {} });
    }

    const payload = (await metricsRes.json()) as unknown;
    if (!Array.isArray(payload)) {
      if (debug) return json({ error: "not_array", payload: String(payload).slice(0, 300) });
      return json({ views: {} });
    }

    const views: Record<string, number> = {};
    for (const metric of payload) {
      if (
        typeof metric === "object" &&
        metric !== null &&
        "x" in metric &&
        "y" in metric &&
        typeof metric.x === "string" &&
        metric.x.startsWith("/articles/") &&
        typeof metric.y === "number"
      ) {
        views[metric.x] = metric.y;
      }
    }

    return json({ views, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Umami error:", error);
    return json({ views: {} });
  }
};
