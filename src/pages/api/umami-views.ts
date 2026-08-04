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
    const shareUrl = `${UMAMI_BASE}/api/share/${SHARE_SLUG}`;
    console.log(`[umami] Fetching share from: ${shareUrl}`);
    const shareRes = await fetch(shareUrl);
    console.log(`[umami] Share response: ${shareRes.status} ${shareRes.headers.get("content-type")}`);

    if (!shareRes.ok) {
      const body = await shareRes.text().catch(() => "");
      console.error(`[umami] Share failed: ${shareRes.status} — body: ${body.slice(0, 200)}`);
      return json({ views: {} });
    }

    const shareData = (await shareRes.json()) as {
      token?: string;
      websiteId?: string;
    };
    const { token, websiteId } = shareData;
    console.log(`[umami] Got token: ${!!token}, websiteId: ${websiteId}`);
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
    const metricsUrl = `${UMAMI_BASE}/api/websites/${websiteId}/metrics?${query}`;
    console.log(`[umami] Fetching metrics from: ${metricsUrl}`);
    const metricsRes = await fetch(metricsUrl, {
      headers: {
        "x-umami-share-token": token,
        "x-umami-share-context": "1",
      },
    });
    console.log(`[umami] Metrics response: ${metricsRes.status}`);

    if (!metricsRes.ok) {
      const body = await metricsRes.text().catch(() => "");
      console.error(`[umami] Metrics failed: ${metricsRes.status} — body: ${body.slice(0, 200)}`);
      return json({ views: {} });
    }

    const payload = (await metricsRes.json()) as unknown;
    console.log(`[umami] Metrics payload type: ${typeof payload}, isArray: ${Array.isArray(payload)}, length: ${Array.isArray(payload) ? payload.length : "n/a"}`);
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
