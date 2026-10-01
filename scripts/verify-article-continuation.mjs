import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

const output = process.argv[2] ?? ".vercel/output/static";
const sitemap = await readFile(join(output, "sitemap-0.xml"), "utf8");
const cases = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(([, url]) => new URL(url).pathname)
  .filter(path => path.startsWith("/articles/"));
assert.ok(cases.length > 0, "Expected published case study pages");
for (const path of cases) {
  const html = await readFile(join(output, path.slice(1), "index.html"), "utf8");
  const continuation = html.split('id="article-continuation"')[1]?.split("</main>")[0];
  assert.ok(continuation, `${path}: must have an article ending`);
  assert.match(continuation, /href="\/contact"/);
  assert.match(continuation, /<h2\b[^>]*>[\s\S]*?Working on a similar problem/);
  const links = [...continuation.matchAll(/href="(\/articles\/[^"#?]+)"/g)].map(([, href]) => href);
  assert.equal(links.length, 2, `${path}: must offer two related cases`);
  assert.equal(new Set(links).size, 2, "Related cases must be distinct");
  assert.ok(!links.includes(path), `${path}: cannot recommend itself`);
  for (const href of links) {
    assert.ok(cases.includes(href), "Related cases must be published in sitemap");
    await access(join(output, href.slice(1), "index.html"));
  }
}
process.stdout.write(`Verified contact endings and two non-self published destinations on ${cases.length} cases.\n`);
