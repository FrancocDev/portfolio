import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

// Validate generated navigation and content, not component implementation.
const output = process.argv[2] ?? ".vercel/output/static";
const html = await readFile(join(output, "index.html"), "utf8");
assert.match(html, /<title>[^<]*Full-Stack[^<]*Product Engineer/);
const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map(
  ([, heading]) => heading.replace(/<[^>]*>/g, "").trim(),
);
assert.ok(headings.indexOf("About") < headings.indexOf("Selected work"));
assert.ok(headings.indexOf("Selected work") < headings.indexOf("Stack"));
assert.match(html, /href="#selected-work"/);
assert.match(html, /id="selected-work"/);
assert.match(html, /href="\/contact"[^>]*>\s*Get in touch/);
const selected = html.split('id="selected-work"')[1]?.split("</section>")[0];
assert.ok(selected, "Selected work section must exist");
const links = [...selected.matchAll(/href="(\/articles\/[^"#?]+)"/g)].map(
  ([, href]) => href,
);
assert.equal(links.length, 3, "Home must expose three professional cases");
assert.equal(new Set(links).size, 3, "Case links must be distinct");
for (const href of links) {
  await access(join(output, href.slice(1), "index.html"));
}
assert.match(html, /download-resume-btn/);
process.stdout.write("Verified home title, evidence ordering, CTAs and three built case destinations.\n");
