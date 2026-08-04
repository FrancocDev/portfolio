import type { APIRoute } from "astro";
import { fetchArticleViewCounts, readUmamiConfig } from "@/lib/umami-views";

export const prerender = false;

const CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": CACHE_CONTROL },
  });
}

export const GET: APIRoute = async () => {
  const config = readUmamiConfig(process.env);

  if (!config) {
    return json({ error: "Umami view counts are not configured" }, 503);
  }

  try {
    const views = await fetchArticleViewCounts(config);
    return json({ views, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Unable to retrieve Umami article views", error);
    return json({ error: "Unable to retrieve article views" }, 502);
  }
};
