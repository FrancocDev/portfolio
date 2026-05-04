import { getCollection } from "astro:content";
import { SITE } from "@/lib/config";

export async function GET() {
  const articles = await getCollection("blog", ({ data }) => !data.draft);
  const sortedArticles = articles.sort(
    (a, b) => b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime()
  );

  const rssItems = sortedArticles
    .map(article => {
      const url = new URL(`/articles/${article.id}`, SITE.url).toString();
      return `
    <item>
      <title>${escapeXml(article.data.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${article.data.pubDatetime.toUTCString()}</pubDate>
      <description>${escapeXml(article.data.description)}</description>
    </item>`;
    })
    .join("");

  const rss = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE.title)} — Software Engineering Notes</title>
    <link>${SITE.url}</link>
    <description>Articles, tutorials, and insights on full-stack development.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/xml",
    },
  });
}

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
