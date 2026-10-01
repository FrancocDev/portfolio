import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Run after `bun run build`; verify the public HTML, not component source.
const output = process.argv[2] ?? ".vercel/output/static";
const sitemap = await readFile(join(output, "sitemap-0.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
assert.ok(urls.length > 0, "Sitemap must contain public pages");
urls.push("https://francoc.dev/404");
let personPages = 0;

for (const url of urls) {
  const path = new URL(url).pathname;
  const file =
    path === "/404"
      ? "404.html"
      : path === "/"
        ? "index.html"
        : join(path.slice(1), "index.html");
  const html = await readFile(join(output, file), "utf8");
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  assert.equal(headings.length, 1, `${path}: expected one main topic H1`);
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  assert.match(main, /<h1\b/i, `${path}: H1 must belong to the main content`);
  const text = headings[0][1].replace(/<[^>]+>/g, "").trim();
  assert.ok(text.length > 0, `${path}: H1 must have text`);

  for (const [, data] of html.matchAll(
    /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    const schema = JSON.parse(data);
    if (schema["@type"] === "Person") {
      personPages += 1;
      assert.equal(schema.jobTitle, "Full-Stack Engineer", `${path}: Person role`);
    }
  }
  process.stdout.write(`${path}: ${text}\n`);
}
assert.ok(personPages > 0, "Expected at least one Person schema page");
process.stdout.write(`Verified ${urls.length} pages and ${personPages} Person schemas.\n`);
