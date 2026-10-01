import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

const output = process.argv[2] ?? ".vercel/output/static";
const baseline = process.argv[3];
const sitemap = await readFile(join(output, "sitemap-0.xml"), "utf8");
const urls = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url).sort();
if (baseline) {
  assert.deepEqual(urls(sitemap), urls(await readFile(baseline, "utf8")), "Public URL set must remain unchanged");
}
const expected = ["/", "/articles", "/projects", "/certifications", "/stack", "/contact"];
for (const path of ["articles", "projects", "labs"]) {
  const html = await readFile(join(output, path, "index.html"), "utf8");
  const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, `${path}: navigation must exist`);
  const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-track="nav_click"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, expected.length * 2, "Desktop and mobile navigation must both exist");
  for (const start of [0, expected.length]) {
    const group = links.slice(start, start + expected.length);
    assert.deepEqual(group.map(([, href]) => href), expected);
    assert.match(group[1][2], /Articles/);
    assert.match(group[2][2], /Projects/);
  }
  assert.match(html, /<h1\b[^>]*>/);
}
const projects = await readFile(join(output, "projects/index.html"), "utf8");
assert.match(projects, /do not imply client employment/);
assert.doesNotMatch(projects, /Core projects are my main production work/);
const labs = await readFile(join(output, "labs/index.html"), "utf8");
const section = projects.match(/<section\b[^>]*id="labs"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert.ok(section, "Projects must include a dedicated Labs subsection");
assert.match(section, /<h2\b[^>]*>[\s\S]*?Labs/);
const cards = html => [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)].map(([, card]) => ({
  href: card.match(/href="(\/labs\/[^"#?]+)"/)?.[1],
  name: card.match(/<h[23]\b[^>]*>([^<]+)<\/h[23]>/)?.[1],
  status: card.match(/<span\b[^>]*>\s*(planned|building|shipped)\s*<\/span>/)?.[1],
}));
const projectLabs = cards(section);
assert.equal(projectLabs.length, 3, "Projects must expose the three published Labs");
assert.deepEqual(projectLabs, cards(labs), "Both Labs listings must retain the same names, statuses, order and destinations");
assert.equal((section.match(/<h3\b/g) ?? []).length, projectLabs.length, "Labs cards must sit below the subsection H2");
for (const card of projectLabs) {
  assert.ok(card.href && card.name && card.status, "Each Lab must have a name, status and detail destination");
  await access(join(output, card.href.slice(1), "index.html"));
}
for (const [path, title] of [["articles", "Articles"], ["projects", "Projects"]]) {
  const html = await readFile(join(output, path, "index.html"), "utf8");
  assert.match(html, new RegExp(`<h1\\b[^>]*>[\\s\\S]*?${title}`));
}
process.stdout.write("Verified Articles/Projects navigation, integrated Labs with preserved statuses/destinations and unchanged public URLs.\n");
