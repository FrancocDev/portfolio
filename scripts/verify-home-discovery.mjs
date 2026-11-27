import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";

// Validate generated navigation and content, not component implementation.
const output = process.argv[2] ?? ".vercel/output/static";
const html = await readFile(join(output, "index.html"), "utf8");
assert.match(html, /<title>[^<]*Full-Stack[^<]*Product Engineer/);
const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
assert.ok(main, "Home main content must exist");
const headings = [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map(
  ([, heading]) => heading.replace(/<[^>]*>/g, "").replace(/&#39;/g, "'").trim(),
);
assert.deepEqual(headings, ["About", "Experience", "Selected work", "Open source contributions", "Languages", "Stack", "Education", "Let's build something"]);
assert.ok(main.indexOf("<h1") < main.indexOf("<h2"), "Profile must precede the sections");
// Restrained home: no hero CTAs. The only "Get in touch" is the closing contact
// section after Education.
assert.doesNotMatch(main, /href="#selected-work"|View case studies/);
assert.equal(main.match(/Get in touch/g)?.length ?? 0, 1, "Home has one closing contact CTA");
assert.ok(
  main.indexOf("Get in touch") > main.indexOf(">Education<"),
  "The contact CTA must close the page, not lead it",
);
assert.match(main, /<section id="contact"/);
assert.doesNotMatch(main, /href="\/labs"/);
assert.match(main, /href="\/contact"[^>]*>\s*Contact me/);
assert.match(main, /I build reliable SaaS products, integrations, and AI-powered tools\./);
assert.match(main, /id="selected-work"/);
const selected = main.split('id="selected-work"')[1]?.split("</section>")[0];
assert.ok(selected, "Selected work section must exist");
assert.match(selected, /href="\/articles"[^>]*>\s*View all articles/);
const links = [...selected.matchAll(/href="(\/articles\/[^"#?]+)"/g)].map(
  ([, href]) => href,
);
assert.equal(links.length, 3, "Home must expose three professional cases");
assert.equal(new Set(links).size, 3, "Case links must be distinct");
for (const href of links) {
  await access(join(output, href.slice(1), "index.html"));
}
assert.match(main, /<a\b[^>]*href="[^"]+"[^>]*data-track="resume_view"[^>]*>\s*View/);
assert.match(main, /<button\b[^>]*id="download-resume-btn"/);
process.stdout.write("Verified restrained home, complete section order, closing contact CTA, retained contact/resume and three built article destinations.\n");
