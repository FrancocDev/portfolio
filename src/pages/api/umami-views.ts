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

export const GET: APIRoute = async () => {
  try {
    // Get share token — no auth needed
    const shareRes = await fetch(`${UMAMI_BASE}/api/share/${SHARE_SLUG}`);
    if (!shareRes.ok) {
      console.error(`Umami share failed: ${shareRes.status}`);
      return json({ views: {} });
    }

    const shareData = (await shareRes.json()) as {
      token?: string;
      websiteId?: string;
    };
    const { token, websiteId } = shareData;
    if (!token || !websiteId) {
      return json({ views: {} });
    }

    // Fetch metrics using share headers
    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });

    const metricsRes = await fetch(
      `${UMAMI_BASE}/api/websites/${websiteId}/metrics?${query}`,
      {
        headers: {
          "x-umami-share-token": token,
          "x-umami-share-context": "1",
        },
      }
    );

    if (!metricsRes.ok) {
      console.error(`Umami metrics failed: ${metricsRes.status}`);
      return json({ views: {} });
    }

    const payload = (await metricsRes.json()) as unknown;
    if (!Array.isArray(payload)) {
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
