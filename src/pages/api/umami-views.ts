import type { APIRoute } from "astro";

export const prerender = false;

const UMAMI_BASE = "https://umami.francoc.dev";
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}

export const GET: APIRoute = async () => {
  const websiteId = process.env.UMAMI_WEBSITE_ID;
  if (!websiteId) return json({ error: "UMAMI_WEBSITE_ID not set" }, 503);

  try {
    // Use the public share endpoint — no auth needed
    // First get a share token, then fetch stats
    const shareResponse = await fetch(
      `${UMAMI_BASE}/api/share/${websiteId}`
    );

    if (!shareResponse.ok) {
      // Fallback: return empty views so the page still works
      console.warn(`Umami share endpoint returned ${shareResponse.status}`);
      return json({ views: {}, updatedAt: new Date().toISOString() });
    }

    const shareData = (await shareResponse.json()) as { share_id?: string };
    const shareId = shareData?.share_id;
    if (!shareId) {
      return json({ views: {}, updatedAt: new Date().toISOString() });
    }

    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });

    const statsResponse = await fetch(
      `${UMAMI_BASE}/api/share/${shareId}/metrics?${query}`
    );

    if (!statsResponse.ok) {
      console.warn(`Umami stats returned ${statsResponse.status}`);
      return json({ views: {}, updatedAt: new Date().toISOString() });
    }

    const payload = (await statsResponse.json()) as unknown;
    if (!Array.isArray(payload)) {
      return json({ views: {}, updatedAt: new Date().toISOString() });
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
    console.error("Umami proxy error:", error);
    return json({ views: {}, updatedAt: new Date().toISOString() });
  }
};
