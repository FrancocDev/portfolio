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

async function getBearerToken(): Promise<string> {
  const username = process.env.UMAMI_USERNAME;
  const password = process.env.UMAMI_PASSWORD;
  if (!username || !password) throw new Error("Missing Umami credentials");

  const response = await fetch(`${UMAMI_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    throw new Error(`Umami auth failed: ${response.status}`);
  }

  const payload = (await response.json()) as { token?: string };
  if (!payload.token) throw new Error("Umami returned no token");
  return payload.token;
}

export const GET: APIRoute = async () => {
  const websiteId = process.env.UMAMI_WEBSITE_ID;
  if (!websiteId) return json({ error: "UMAMI_WEBSITE_ID not set" }, 503);

  try {
    const token = await getBearerToken();
    const query = new URLSearchParams({
      startAt: "0",
      endAt: String(Date.now()),
      type: "path",
      limit: "500",
    });
    const url =
      `${UMAMI_BASE}/api/websites/${websiteId}/metrics/expanded?${query}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(`Umami metrics failed: ${response.status}`);
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) {
      throw new Error("Umami metrics response was not an array");
    }

    const views: Record<string, number> = {};
    for (const metric of payload) {
      if (
        typeof metric === "object" &&
        metric !== null &&
        "name" in metric &&
        "pageviews" in metric &&
        typeof metric.name === "string" &&
        metric.name.startsWith("/articles/") &&
        typeof metric.pageviews === "number" &&
        Number.isFinite(metric.pageviews)
      ) {
        views[metric.name] = metric.pageviews;
      }
    }

    return json({ views, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Umami proxy error:", error);
    return json({ error: "Unable to retrieve article views" }, 502);
  }
};
