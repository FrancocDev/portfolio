import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const output = process.argv[2] ?? ".vercel/output/static";
const baseline = process.argv[3];
const sitemap = await readFile(join(output, "sitemap-0.xml"), "utf8");
const urls = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url).sort();
if (baseline) {
  assert.deepEqual(urls(sitemap), urls(await readFile(baseline, "utf8")), "Public URL set must remain unchanged");
}
const expected = ["/", "/articles", "/projects", "/labs", "/certifications", "/stack", "/contact"];
for (const path of ["articles", "projects", "labs"]) {
  const html = await readFile(join(output, path, "index.html"), "utf8");
  const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, `${path}: navigation must exist`);
  const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-track="nav_click"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, expected.length * 2, "Desktop and mobile navigation must both exist");
  for (const start of [0, expected.length]) {
    const group = links.slice(start, start + expected.length);
    assert.deepEqual(group.map(([, href]) => href), expected);
    assert.match(group[1][2], /Case studies/);
    assert.match(group[2][2], /Independent projects/);
  }
  assert.match(html, /<h1\b[^>]*>/);
}
const projects = await readFile(join(output, "projects/index.html"), "utf8");
assert.match(projects, /do not imply client employment/);
assert.doesNotMatch(projects, /Core projects are my main production work/);
process.stdout.write("Verified unchanged navigation paths, professional-first ordering and category separation.\n");
