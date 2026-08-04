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
  const token = process.env.UMAMI_API_TOKEN;
  if (!websiteId || !token) return json({ error: "Umami not configured" }, 503);

  try {
    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });
    const url =
      `${UMAMI_BASE}/api/websites/${websiteId}/metrics?${query}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      console.error(`Umami metrics failed: ${response.status}`);
      return json({ views: {} });
    }

    const payload = (await response.json()) as unknown;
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
