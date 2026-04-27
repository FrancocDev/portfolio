#!/usr/bin/env node
/* eslint-disable no-console */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import matter from "gray-matter";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PROJECTS_DIR = path.join(ROOT, "src", "data", "projects");
const CERTIFICATIONS_DIR = path.join(ROOT, "src", "data", "certifications");
const PROFILE_FILE = path.join(ROOT, "src", "lib", "constants", "profile.ts");
const EXPERIENCE_FILE = path.join(ROOT, "src", "lib", "constants", "experience.ts");
const EDUCATION_FILE = path.join(ROOT, "src", "lib", "constants", "education.ts");
const TECH_STACK_FILE = path.join(ROOT, "src", "lib", "constants", "tech-stack.ts");
const SNAPSHOT_FILE = path.join(ROOT, ".cache", "rxresume-last.json");

const CATEGORY_ORDER = [
    "Languages",
    "Frontend",
    "Backend",
    "Databases",
    "Cloud & Hosting",
    "Auth & Services",
    "Developer Tools",
];

const args = process.argv.slice(2);
const command = args[0];
const dryRun = args.includes("--dry-run");
const force = args.includes("--yes") || args.includes("--force");
const FETCH_TIMEOUT_MS = Number(process.env.RXRESUME_FETCH_TIMEOUT_MS ?? 15000);
const FETCH_MAX_RETRIES = Number(process.env.RXRESUME_FETCH_RETRIES ?? 3);

let prompt;

function parseEnvLine(line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return null;

    const equalIndex = trimmed.indexOf("=");
    if (equalIndex < 0) return null;

    const key = trimmed.slice(0, equalIndex).trim();
    let value = trimmed.slice(equalIndex + 1).trim();

    if (!key) return null;

    if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
    ) {
        value = value.slice(1, -1);
    }

    return [key, value];
}

async function loadDotEnvFiles() {
    const candidates = [
        path.join(ROOT, ".env"),
        path.join(ROOT, ".env.local"),
    ];

    for (const filePath of candidates) {
        try {
            const raw = await fs.readFile(filePath, "utf8");
            for (const line of raw.split(/\r?\n/)) {
                const entry = parseEnvLine(line);
                if (!entry) continue;

                const [key, value] = entry;
                if (process.env[key] === undefined) {
                    process.env[key] = value;
                }
            }
        } catch (error) {
            if (!(error instanceof Error) || !String(error.message).includes("ENOENT")) {
                throw error;
            }
        }
    }
}

await loadDotEnvFiles();

const BASE_URL = process.env.RXRESUME_BASE_URL ?? "https://rxresu.me";
const RESUME_ID = process.env.RXRESUME_RESUME_ID;
const API_KEY = process.env.RXRESUME_API_KEY;

const usage = `
Usage:
  node scripts/rxresume-sync.mjs pull-projects [--dry-run] [--yes]
  node scripts/rxresume-sync.mjs pull-certifications [--dry-run]
  node scripts/rxresume-sync.mjs pull-headline [--dry-run] [--yes]
  node scripts/rxresume-sync.mjs pull-experience [--dry-run] [--yes]
  node scripts/rxresume-sync.mjs pull-tech-stack [--dry-run] [--yes]
  node scripts/rxresume-sync.mjs all [--dry-run] [--yes]

Required environment variables:
  RXRESUME_RESUME_ID
  RXRESUME_API_KEY

Optional:
  RXRESUME_BASE_URL (default: https://rxresu.me)
  RXRESUME_SNAPSHOT_FILE (default: .cache/rxresume-last.json)
  RXRESUME_ALLOW_STALE_SNAPSHOT=true|false (default: true)
  --yes / --force (auto-confirm overwrite/delete prompts)
`;

function normalizeWhitespace(value) {
    return String(value ?? "")
        .replace(/\s+/g, " ")
        .trim();
}

function buildDiffPreview(currentRaw, nextRaw, maxLines = 80) {
    const currentLines = String(currentRaw).split("\n");
    const nextLines = String(nextRaw).split("\n");
    const out = [];

    let i = 0;
    let j = 0;

    while ((i < currentLines.length || j < nextLines.length) && out.length < maxLines) {
        const left = currentLines[i];
        const right = nextLines[j];

        if (left === right) {
            i += 1;
            j += 1;
            continue;
        }

        const nextLeft = i + 1 < currentLines.length ? currentLines[i + 1] : undefined;
        const nextRight = j + 1 < nextLines.length ? nextLines[j + 1] : undefined;

        // Deletion on current side
        if (left !== undefined && nextLeft === right) {
            out.push(`- ${i + 1}: ${left}`);
            i += 1;
            continue;
        }

        // Insertion on next side
        if (right !== undefined && left === nextRight) {
            out.push(`+ ${j + 1}: ${right}`);
            j += 1;
            continue;
        }

        // Replacement
        if (left !== undefined) {
            out.push(`- ${i + 1}: ${left}`);
            i += 1;
        }
        if (right !== undefined && out.length < maxLines) {
            out.push(`+ ${j + 1}: ${right}`);
            j += 1;
        }
    }

    if (out.length === 0) {
        return "(No visible line differences)";
    }

    if (i < currentLines.length || j < nextLines.length) {
        out.push(`... diff truncated after ${maxLines} changed lines`);
    }

    return out.join("\n");
}

function htmlToText(value) {
    return normalizeWhitespace(String(value ?? "").replace(/<[^>]*>/g, " "));
}

function extractHtmlListItems(value) {
    const html = String(value ?? "");
    const matches = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
    return matches
        .map(match => htmlToText(match[1]))
        .filter(Boolean);
}

function extractSkillsFromText(value) {
    const content = htmlToText(value).toLowerCase();
    if (!content) return [];

    const skillMatchers = [
        [/\bnext\.?js\b/i, "Next.js"],
        [/\bnest\.?js\b/i, "NestJS"],
        [/\breact\b/i, "React"],
        [/\btypescript\b/i, "TypeScript"],
        [/\bjavascript\b/i, "JavaScript"],
        [/\bpostgres(?:ql)?\b/i, "PostgreSQL"],
        [/\baws\b/i, "AWS"],
        [/\bgcp\b/i, "GCP"],
        [/\bstripe\s+connect\b/i, "Stripe Connect"],
        [/\bstripe\b/i, "Stripe"],
        [/\bquickbooks\b/i, "QuickBooks API"],
        [/\bphp\b/i, "PHP"],
        [/\bhtml5\b/i, "HTML5"],
        [/\bcss3\b/i, "CSS3"],
        [/\bci\/?cd\b/i, "CI/CD"],
    ];

    const found = [];
    for (const [pattern, skill] of skillMatchers) {
        if (pattern.test(content)) {
            found.push(skill);
        }
    }

    return uniqueSorted(found);
}

function escapeSingleQuoted(value) {
    return String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function normalizeCategoryName(value) {
    const key = normalizeWhitespace(value).toLowerCase();

    if (!key) return null;
    if (key.includes("language")) return "Languages";
    if (key.includes("frontend") || key.includes("front-end") || key.includes("ui")) return "Frontend";
    if (key.includes("backend") || key.includes("back-end")) return "Backend";
    if (key.includes("database") || key.includes("data")) return "Databases";
    if (key.includes("cloud") || key.includes("hosting") || key.includes("devops") || key.includes("infrastructure")) return "Cloud & Hosting";
    if (key.includes("auth") || key.includes("service")) return "Auth & Services";
    if (key.includes("tool")) return "Developer Tools";

    return null;
}

function normalizeTechName(value) {
    const normalized = normalizeWhitespace(value);
    if (!normalized) return "";

    const aliases = {
        "js": "JavaScript",
        "javascript": "JavaScript",
        "ts": "TypeScript",
        "typescript": "TypeScript",
        "node": "Node.js",
        "nodejs": "Node.js",
        "react.js": "React",
        "nextjs": "Next.js",
        "next js": "Next.js",
        "postgres": "PostgreSQL",
        "postgresql": "PostgreSQL",
        "material ui": "Material UI",
        "mui": "Material UI",
        "shadcn/ui": "shadcn",
        "shadcnui": "shadcn",
        "github": "GitHub",
        "git hub": "GitHub",
        "html": "HTML5",
        "css": "CSS3",
        "tailwind": "Tailwind CSS",
        "tailwindcss": "Tailwind CSS",
        "aws": "AWS",
        "express": "Express.js",
        "nestjs": "NestJS",
    };

    const mapped = aliases[normalized.toLowerCase()];
    return mapped ?? normalized;
}

function formatResumePeriod(item) {
    if (item?.period && normalizeWhitespace(item.period)) {
        return normalizeWhitespace(item.period);
    }

    if (item?.date && normalizeWhitespace(item.date)) {
        return normalizeWhitespace(item.date);
    }

    const start = normalizeWhitespace(item?.startDate ?? "");
    const end = normalizeWhitespace(item?.endDate ?? "");
    if (start && end) return `${start} - ${end}`;
    if (start && item?.current) return `${start} - present`;
    if (start) return `${start} - present`;

    return "";
}

function buildExperienceDescription(item) {
    const descriptionHtml = item?.description || item?.summary || "";
    const listItems = extractHtmlListItems(descriptionHtml);
    if (listItems.length > 0) {
        return listItems.map(line => `- ♦ ${line}`).join("\n");
    }

    const summary = htmlToText(descriptionHtml);
    const highlights = Array.isArray(item?.highlights)
        ? item.highlights.map(line => normalizeWhitespace(htmlToText(line))).filter(Boolean)
        : [];

    const lines = [];
    if (summary) lines.push(`- ♦ ${summary}`);
    for (const line of highlights) {
        lines.push(`- ♦ ${line}`);
    }

    return lines.join("\n");
}

function isMeaningfulExperiencePosition(position) {
    const title = normalizeWhitespace(position.title || "");
    const year = normalizeWhitespace(position.year || "");
    const description = normalizeWhitespace(position.description || "");
    const skillsCount = Array.isArray(position.skills) ? position.skills.filter(Boolean).length : 0;

    if (!title || title.toLowerCase() === "role") {
        return false;
    }

    return Boolean(year || description || skillsCount > 0);
}

function extractHeadlineFromResume(resume) {
    const basics = resume?.data?.basics ?? {};
    const sectionSummary = resume?.data?.sections?.summary;

    return normalizeWhitespace(
        basics.headline || basics.label || sectionSummary?.headline || sectionSummary?.title || ""
    );
}

function buildExperienceFileContent(resume) {
    const items = resume?.data?.sections?.experience?.items ?? [];
    if (!Array.isArray(items)) {
        throw new Error("Experience section is not an array.");
    }

    const grouped = new Map();
    for (const item of items) {
        if (item?.hidden) {
            continue;
        }

        // Skip education items - they are handled separately
        const company = normalizeWhitespace(item?.company || "Unknown");
        if (company === "Education") {
            continue;
        }

        if (!grouped.has(company)) grouped.set(company, []);

        const baseSkills = uniqueSorted((Array.isArray(item?.keywords) ? item.keywords : []).map(normalizeTechName).filter(Boolean));
        const roles = Array.isArray(item?.roles) ? item.roles : [];

        if (roles.length > 0) {
            for (const role of roles) {
                const next = {
                    title: normalizeWhitespace(role?.position || role?.title || item?.position || item?.title || "Role"),
                    year: formatResumePeriod(role) || formatResumePeriod(item),
                    description: buildExperienceDescription(role),
                    skills: uniqueSorted([
                        ...baseSkills,
                        ...extractSkillsFromText(item?.description),
                        ...extractSkillsFromText(role?.description),
                    ]),
                };

                if (!isMeaningfulExperiencePosition(next)) {
                    continue;
                }

                grouped.get(company).push(next);
            }
            continue;
        }

        const next = {
            title: normalizeWhitespace(item?.position || item?.title || "Role"),
            year: formatResumePeriod(item),
            description: buildExperienceDescription(item),
            skills: uniqueSorted([
                ...baseSkills,
                ...extractSkillsFromText(item?.description),
            ]),
        };

        if (!isMeaningfulExperiencePosition(next)) {
            continue;
        }

        grouped.get(company).push(next);
    }

    const meaningfulCount = [...grouped.values()].reduce((sum, positions) => sum + positions.length, 0);
    if (meaningfulCount === 0) {
        throw new Error(
            "Resume experience payload appears empty or placeholder-only. Skipping local experience update to avoid data loss."
        );
    }

    const blocks = [];
    for (const [company, positions] of grouped.entries()) {
        const positionsBlock = positions.map(position => {
            const skillsBlock = position.skills.map(skill => `          "${escapeSingleQuoted(skill)}",`).join("\n");
            return `      {\n        title: "${escapeSingleQuoted(position.title)}",\n        year: "${escapeSingleQuoted(position.year)}",\n        description: \`\n${position.description}\n            \`,\n        skills: [\n${skillsBlock}\n        ],\n      },`;
        }).join("\n");

        blocks.push(`  {\n    company: "${escapeSingleQuoted(company)}",\n    positions: [\n${positionsBlock}\n    ],\n  },`);
    }

    return `import type { Experience } from "../types";\n\nexport const EXPERIENCES: Experience[] = [\n${blocks.join("\n\n")}\n];\n`;
}

function buildEducationFileContent(resume) {
    const items = resume?.data?.sections?.experience?.items ?? [];
    if (!Array.isArray(items)) {
        throw new Error("Experience section is not an array.");
    }

    // Filter for education items only
    const educationItems = items.filter(item => !item?.hidden && (item?.company || "Unknown").trim() === "Education");

    if (educationItems.length === 0) {
        throw new Error(
            "No education entries found in resume. Skipping local education update to avoid data loss."
        );
    }

    const entries = [];
    for (const item of educationItems) {
        const baseSkills = uniqueSorted((Array.isArray(item?.keywords) ? item.keywords : []).map(normalizeTechName).filter(Boolean));
        const roles = Array.isArray(item?.roles) ? item.roles : [];

        if (roles.length > 0) {
            for (const role of roles) {
                const entry = {
                    title: normalizeWhitespace(role?.position || role?.title || item?.position || item?.title || "Program"),
                    institution: normalizeWhitespace(item?.location || "Unknown Institution"),
                    year: formatResumePeriod(role) || formatResumePeriod(item),
                    description: buildExperienceDescription(role),
                    skills: uniqueSorted([
                        ...baseSkills,
                        ...extractSkillsFromText(item?.description),
                        ...extractSkillsFromText(role?.description),
                    ]),
                };
                entries.push(entry);
            }
        } else {
            const entry = {
                title: normalizeWhitespace(item?.position || item?.title || "Program"),
                institution: normalizeWhitespace(item?.location || "Unknown Institution"),
                year: formatResumePeriod(item),
                description: buildExperienceDescription(item),
                skills: uniqueSorted([
                    ...baseSkills,
                    ...extractSkillsFromText(item?.description),
                ]),
            };
            entries.push(entry);
        }
    }

    const educationEntries = entries.map(entry => {
        const skillsBlock = entry.skills.map(skill => `      "${escapeSingleQuoted(skill)}",`).join("\n");
        return `  {\n    title: "${escapeSingleQuoted(entry.title)}",\n    institution: "${escapeSingleQuoted(entry.institution)}",\n    year: "${escapeSingleQuoted(entry.year)}",\n    description: \`\n${entry.description}\n    \`,\n    skills: [\n${skillsBlock}\n    ],\n  },`;
    }).join("\n");

    return `import type { Education } from "../types";\n\nexport const EDUCATION: Education[] = [\n${educationEntries}\n];\n`;
}

function buildTechStackFileContent(resume) {
    const skillItems = resume?.data?.sections?.skills?.items ?? [];
    if (!Array.isArray(skillItems)) {
        throw new Error("Skills section is not an array.");
    }

    const byCategory = {
        Languages: [],
        Frontend: [],
        Backend: [],
        Databases: [],
        "Cloud & Hosting": [],
        "Auth & Services": [],
        "Developer Tools": [],
    };

    for (const item of skillItems) {
        const category = normalizeCategoryName(item?.name);
        if (!category) continue;

        const keywords = Array.isArray(item?.keywords) ? item.keywords : [];
        for (const keyword of keywords) {
            const normalized = normalizeTechName(keyword);
            if (normalized && !byCategory[category].includes(normalized)) {
                byCategory[category].push(normalized);
            }
        }
    }

    const iconMap = {
        JavaScript: "JavaScript",
        TypeScript: "TypeScript",
        HTML5: "HTML5",
        CSS3: "CSS3",
        Astro: "Astro",
        "Next.js": "NextJs",
        React: "React",
        "Tailwind CSS": "TailwindCSS",
        "Material UI": "MaterialUI",
        shadcn: "ShadcnUI",
        NestJS: "NestJS",
        Hono: "HonoIcon",
        "Express.js": "ExpressJsDark",
        "Node.js": "NodeJs",
        PostgreSQL: "PostgreSQL",
        AWS: "AWS",
        Cloudflare: "Cloudflare",
        Vercel: "VercelIcon",
        "Better Auth": "BetterAuthIcon",
        Stripe: "StripeIcon",
        Git: "Git",
        GitHub: "GitHubDark",
        "Claude Code": "ClaudeCodeIcon",
        Cursor: "CursorIcon",
    };

    const devIconImports = new Set();
    const customImports = new Set();
    const entries = [];
    const unknownTechs = new Set();

    for (const category of CATEGORY_ORDER) {
        const techs = uniqueSorted(byCategory[category]);
        for (const tech of techs) {
            const icon = iconMap[tech];
            if (!icon) {
                unknownTechs.add(tech);
                continue;
            }
            if (["BetterAuthIcon", "ClaudeCodeIcon", "CursorIcon", "HonoIcon", "StripeIcon", "VercelIcon"].includes(icon)) {
                customImports.add(icon);
            } else {
                devIconImports.add(icon);
            }

            entries.push(`  {\n    title: "${escapeSingleQuoted(tech)}",\n    icon: ${icon},\n    category: "${category}",\n  },`);
        }
    }

    const devImportNames = [...devIconImports].sort();
    const devImportBlock = devImportNames.length > 0
        ? `import {\n${devImportNames.map(name => `  ${name},`).join("\n")}\n} from "developer-icons";`
        : "";

    const customImportMap = {
        BetterAuthIcon: "@/components/ui/icons/better-auth.astro",
        ClaudeCodeIcon: "@/components/ui/icons/claude-code.astro",
        CursorIcon: "@/components/ui/icons/cursor.astro",
        HonoIcon: "@/components/ui/icons/hono.astro",
        StripeIcon: "@/components/ui/icons/stripe.astro",
        VercelIcon: "@/components/ui/icons/vercel.astro",
    };

    const customImportLines = [...customImports]
        .sort()
        .map(name => `import ${name} from "${customImportMap[name]}";`)
        .join("\n");

    if (unknownTechs.size > 0) {
        console.log(`[pull-tech-stack] Skipping ${unknownTechs.size} unmapped technologie(s): ${[...unknownTechs].sort().join(", ")}`);
    }

    return `${devImportBlock ? `${devImportBlock}\n` : ""}import type { ComponentType } from "react";\n${customImportLines ? `${customImportLines}\n` : ""}\nexport type TechCategory = "Languages" | "Frontend" | "Backend" | "Databases" | "Cloud & Hosting" | "Auth & Services" | "Developer Tools";\n\nexport interface Tech {\n  title: string;\n  icon: ComponentType | object;\n  category: TechCategory;\n}\n\nexport const TECH_STACK: Tech[] = [\n${entries.join("\n")}\n];\n`;
}

async function syncTextFileWithPrompt({ label, filePath, nextContent }) {
    const current = await fs.readFile(filePath, "utf8");
    if (normalizeWhitespace(current) === normalizeWhitespace(nextContent)) {
        console.log(`[${label}] No local changes needed.`);
        return;
    }

    console.log(`\n[diff] ${path.relative(ROOT, filePath)}`);
    console.log(buildDiffPreview(current, nextContent));

    const shouldOverwrite = await confirmAction(`Overwrite ${path.relative(ROOT, filePath)} with resume data?`);
    if (!shouldOverwrite) {
        console.log(`[${label}] Skipped by user.`);
        return;
    }

    if (!dryRun) {
        await fs.writeFile(filePath, nextContent, "utf8");
    }

    console.log(`[${label}] ${dryRun ? "Would update" : "Updated"} ${path.relative(ROOT, filePath)}.`);
}

function makeProjectFrontmatterFromResumeItem(item) {
    const plainDescription = htmlToText(item.description);
    const techFromDescription = [];
    const src = plainDescription.toLowerCase();

    if (src.includes("react")) techFromDescription.push("React");
    if (src.includes("next")) techFromDescription.push("Next.js");
    if (src.includes("node")) techFromDescription.push("Node.js");
    if (src.includes("typescript")) techFromDescription.push("TypeScript");
    if (src.includes("javascript")) techFromDescription.push("JavaScript");

    const draftProject = {
        data: {
            name: item.name || "Untitled Project",
            description: plainDescription,
            technologies: uniqueSorted(techFromDescription),
            type: "side",
        },
    };

    return {
        name: item.name || "Untitled Project",
        type: "side",
        sourceCode: "",
        preview: item.website?.url || "",
        technologies: uniqueSorted(techFromDescription),
        description: plainDescription || "Project synced from rxresu.me",
        tags: inferProjectTags(draftProject),
    };
}

function projectMarkdownBody(item) {
    const lines = [
        `# ${item.name}`,
        "",
        "## Overview",
        "",
        `${item.description || "Project synced from rxresu.me."}`,
        "",
    ];

    if (item.preview) {
        lines.push(`- Live Preview: ${item.preview}`);
    }

    if (item.sourceCode) {
        lines.push(`- Source Code: ${item.sourceCode}`);
    }

    return `${lines.join("\n")}\n`;
}

async function confirmAction(message) {
    if (dryRun || force) return true;

    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        console.log(`[skip] ${message} (no interactive terminal, use --yes to auto-confirm)`);
        return false;
    }

    if (!prompt) {
        prompt = readline.createInterface({ input, output });
    }

    const answer = (await prompt.question(`${message} [y/N] `)).trim().toLowerCase();
    return answer === "y" || answer === "yes";
}

async function syncFilesWithPrompts({
    label,
    directory,
    desiredFiles,
}) {
    const existingFiles = (await fs.readdir(directory))
        .filter(file => file.endsWith(".md") || file.endsWith(".mdx"));

    const desiredMap = new Map(desiredFiles.map(item => [item.fileName, item]));
    const existingSet = new Set(existingFiles);

    let created = 0;
    let updated = 0;
    let deleted = 0;
    let skipped = 0;

    for (const item of desiredFiles) {
        const outputPath = path.join(directory, item.fileName);
        const nextRaw = matter.stringify(item.body, item.frontmatter, { lineWidth: 0 });

        if (!existingSet.has(item.fileName)) {
            if (!dryRun) {
                await fs.writeFile(outputPath, nextRaw, "utf8");
            }
            created += 1;
            continue;
        }

        const currentRaw = await fs.readFile(outputPath, "utf8");
        if (normalizeWhitespace(currentRaw) === normalizeWhitespace(nextRaw)) {
            continue;
        }

        console.log(`\n[diff] ${path.relative(ROOT, outputPath)}`);
        console.log(buildDiffPreview(currentRaw, nextRaw));

        const shouldOverwrite = await confirmAction(`Overwrite ${label} file ${item.fileName}?`);
        if (!shouldOverwrite) {
            skipped += 1;
            continue;
        }

        if (!dryRun) {
            await fs.writeFile(outputPath, nextRaw, "utf8");
        }

        updated += 1;
    }

    for (const existing of existingFiles) {
        if (desiredMap.has(existing)) continue;

        const shouldDelete = await confirmAction(`Delete local ${label} file not found in resume: ${existing}?`);
        if (!shouldDelete) {
            skipped += 1;
            continue;
        }

        if (!dryRun) {
            await fs.unlink(path.join(directory, existing));
        }

        deleted += 1;
    }

    console.log(
        `[${label}] ${dryRun ? "Would apply" : "Applied"} changes: ${created} created, ${updated} updated, ${deleted} deleted, ${skipped} skipped.`
    );
}

function ensureApiConfig() {
    if (!RESUME_ID || !API_KEY) {
        throw new Error("Missing RXRESUME_RESUME_ID or RXRESUME_API_KEY.");
    }
}

function wait(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}

function normalizeTag(value) {
    return value
        .toLowerCase()
        .replace(/\+/g, "plus")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function uniqueSorted(items) {
    return [...new Set(items.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function inferProjectTags(project) {
    const tags = [];
    const content = `${project.data.name} ${project.data.description ?? ""}`.toLowerCase();

    tags.push(...(project.data.technologies ?? []).map(tech => normalizeTag(tech)));

    const keywordTags = [
        ["saas", "saas"],
        ["multi-tenant", "multi-tenant"],
        ["stripe", "payments"],
        ["payment", "payments"],
        ["dashboard", "dashboard"],
        ["api", "api-integration"],
        ["backend", "backend"],
        ["frontend", "frontend"],
        ["full stack", "full-stack"],
        ["devops", "devops"],
        ["aws", "aws"],
        ["gcp", "gcp"],
        ["next.js", "nextjs"],
        ["react", "react"],
    ];

    for (const [needle, tag] of keywordTags) {
        if (content.includes(needle)) {
            tags.push(tag);
        }
    }

    if (project.data.type === "core") {
        tags.push("core");
    } else {
        tags.push("side-project");
    }

    return uniqueSorted(tags);
}

function inferCertificationTags(item) {
    const source = `${item.title ?? ""} ${item.issuer ?? ""}`.toLowerCase();
    const tags = [];

    const tagRules = [
        ["english", "language"],
        ["ef set", "english"],
        ["scrum", "agile"],
        ["responsive", "frontend"],
        ["javascript", "javascript"],
        ["algorithm", "algorithms"],
        ["data structure", "computer-science"],
        ["aws", "cloud"],
        ["azure", "cloud"],
        ["cloud", "cloud"],
        ["certified", "certificate"],
    ];

    for (const [needle, tag] of tagRules) {
        if (source.includes(needle)) {
            tags.push(tag);
        }
    }

    if (tags.length === 0) {
        tags.push("professional-development");
    }

    return uniqueSorted(tags);
}

function parseHumanDate(value) {
    if (!value || typeof value !== "string") return null;

    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
        return parsed;
    }

    const withDay = new Date(`01 ${value}`);
    if (!Number.isNaN(withDay.getTime())) {
        return withDay;
    }

    return null;
}

function toISODateOnly(date) {
    return date.toISOString().slice(0, 10);
}

function defaultCertificationScore(display) {
    return display ? 7 : 3;
}

async function readExistingCertificationScore(filePath) {
    try {
        const raw = await fs.readFile(filePath, "utf8");
        const parsed = matter(raw);
        const score = parsed?.data?.score;

        if (typeof score === "number" && Number.isFinite(score)) {
            return score;
        }

        if (typeof score === "string") {
            const numeric = Number(score);
            if (Number.isFinite(numeric)) return numeric;
        }

        return null;
    } catch (error) {
        if (!(error instanceof Error) || !String(error.message).includes("ENOENT")) {
            throw error;
        }
        return null;
    }
}

function slugifyFileName(value) {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);
}

async function fetchResume() {
    ensureApiConfig();

    const base = String(BASE_URL).replace(/\/+$/, "");
    const url = `${base}/api/openapi/resumes/${RESUME_ID}`;
    const snapshotPath = process.env.RXRESUME_SNAPSHOT_FILE
        ? path.resolve(ROOT, process.env.RXRESUME_SNAPSHOT_FILE)
        : SNAPSHOT_FILE;
    const allowStaleSnapshot = (process.env.RXRESUME_ALLOW_STALE_SNAPSHOT ?? "true").toLowerCase() !== "false";
    let lastError = null;

    for (let attempt = 1; attempt <= FETCH_MAX_RETRIES; attempt += 1) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

        try {
            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "x-api-key": API_KEY,
                },
                signal: controller.signal,
            });

            const body = await response.text();

            if (response.ok) {
                const parsed = JSON.parse(body);
                await fs.mkdir(path.dirname(snapshotPath), { recursive: true });
                await fs.writeFile(snapshotPath, JSON.stringify(parsed, null, 2), "utf8");
                return parsed;
            }

            const isRetryable = response.status >= 500 || response.status === 429;
            lastError = new Error(`HTTP ${response.status}: ${body}`);

            if (!isRetryable || attempt === FETCH_MAX_RETRIES) {
                break;
            }

            console.warn(`[rxresume] Attempt ${attempt}/${FETCH_MAX_RETRIES} failed with ${response.status}; retrying...`);
            await wait(Math.min(1000 * attempt, 3000));
        } catch (error) {
            lastError = error;
            if (attempt === FETCH_MAX_RETRIES) {
                break;
            }
            console.warn(`[rxresume] Attempt ${attempt}/${FETCH_MAX_RETRIES} failed (${error instanceof Error ? error.message : String(error)}); retrying...`);
            await wait(Math.min(1000 * attempt, 3000));
        } finally {
            clearTimeout(timeout);
        }
    }

    if (allowStaleSnapshot) {
        try {
            const snapshotRaw = await fs.readFile(snapshotPath, "utf8");
            const snapshot = JSON.parse(snapshotRaw);
            console.warn(`[rxresume] Using stale snapshot at ${path.relative(ROOT, snapshotPath)} because live fetch failed.`);
            return snapshot;
        } catch {
            // No snapshot available; fall through to hard error.
        }
    }

    const details = lastError instanceof Error ? lastError.message : String(lastError);
    throw new Error(
        [
            `Failed to fetch resume after ${FETCH_MAX_RETRIES} attempt(s).`,
            `Endpoint: ${url}`,
            `Details: ${details}`,
            "If this is a temporary RxResume outage (HTTP 500), retry in a few minutes.",
            `No usable snapshot found at ${path.relative(ROOT, snapshotPath)}.`,
            "You can also verify credentials and endpoint with: pnpm sync:headline -- --dry-run",
        ].join("\n")
    );
}

function certificationMarkdownBody(item) {
    const lines = [
        `# ${item.title}`,
        "",
        `Issued by **${item.issuer}**.`,
        "",
    ];

    if (item.sourceUrl) {
        lines.push(`- Credential: ${item.sourceUrl}`);
    }

    return `${lines.join("\n")}\n`;
}

async function pullCertificationsFromResume() {
    const resume = await fetchResume();
    const certifications = resume.data?.sections?.certifications?.items ?? [];

    if (!Array.isArray(certifications)) {
        throw new Error("Certifications section is not an array.");
    }

    const desiredFiles = [];

    for (const cert of certifications) {
        const issueDate = parseHumanDate(cert.date) ?? new Date("2000-01-01T00:00:00.000Z");
        const display = !cert.hidden;
        const tags = inferCertificationTags(cert);

        const fileName = `${slugifyFileName(`${cert.title}-${cert.issuer}`)}.mdx`;
        const outputPath = path.join(CERTIFICATIONS_DIR, fileName);
        const existingScore = await readExistingCertificationScore(outputPath);
        const score = existingScore ?? defaultCertificationScore(display);

        const fm = {
            title: cert.title || "Untitled Certification",
            issuer: cert.issuer || "Unknown Issuer",
            issueDate: toISODateOnly(issueDate),
            sourceUrl: cert.website?.url || "",
            score,
            display,
            tags,
            description: cert.description || "",
        };

        const body = certificationMarkdownBody({
            title: fm.title,
            issuer: fm.issuer,
            sourceUrl: fm.sourceUrl,
            display,
        });

        desiredFiles.push({
            fileName,
            outputPath,
            frontmatter: fm,
            body,
        });
    }

    await syncFilesWithPrompts({
        label: "pull-certifications",
        directory: CERTIFICATIONS_DIR,
        desiredFiles,
    });
}

async function pullProjectsFromResume() {
    const resume = await fetchResume();
    const projects = resume.data?.sections?.projects?.items ?? [];

    if (!Array.isArray(projects)) {
        throw new Error("Projects section is not an array.");
    }

    const desiredFiles = projects.map(project => {
        const fm = makeProjectFrontmatterFromResumeItem(project);
        const fileName = `${slugifyFileName(fm.name)}.mdx`;
        const body = projectMarkdownBody(fm);

        return {
            fileName,
            outputPath: path.join(PROJECTS_DIR, fileName),
            frontmatter: fm,
            body,
        };
    });

    await syncFilesWithPrompts({
        label: "pull-projects",
        directory: PROJECTS_DIR,
        desiredFiles,
    });
}

async function pullHeadlineFromResume() {
    const resume = await fetchResume();
    const headline = extractHeadlineFromResume(resume);

    if (!headline) {
        console.log("[pull-headline] Resume has no headline; skipped.");
        return;
    }

    const source = await fs.readFile(PROFILE_FILE, "utf8");
    const next = source.replace(/role:\s*['"][^'"]*['"],/, `role: '${escapeSingleQuoted(headline)}',`);

    if (next === source) {
        console.log("[pull-headline] No local changes needed.");
        return;
    }

    await syncTextFileWithPrompt({
        label: "pull-headline",
        filePath: PROFILE_FILE,
        nextContent: next,
    });
}

async function pullExperienceFromResume() {
    const resume = await fetchResume();
    let nextContent;

    try {
        nextContent = buildExperienceFileContent(resume);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("Skipping local experience update to avoid data loss.")) {
            console.log(`[pull-experience] ${message}`);
            return;
        }
        throw error;
    }

    await syncTextFileWithPrompt({
        label: "pull-experience",
        filePath: EXPERIENCE_FILE,
        nextContent,
    });
}

async function pullEducationFromResume() {
    const resume = await fetchResume();
    let nextContent;

    try {
        nextContent = buildEducationFileContent(resume);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("Skipping local education update to avoid data loss.")) {
            console.log(`[pull-education] ${message}`);
            return;
        }
        throw error;
    }

    await syncTextFileWithPrompt({
        label: "pull-education",
        filePath: EDUCATION_FILE,
        nextContent,
    });
}

async function pullTechStackFromResume() {
    const resume = await fetchResume();
    const nextContent = buildTechStackFileContent(resume);

    await syncTextFileWithPrompt({
        label: "pull-tech-stack",
        filePath: TECH_STACK_FILE,
        nextContent,
    });
}

async function main() {
    if (!command || command === "--help" || command === "-h") {
        console.log(usage);
        process.exit(0);
    }

    switch (command) {
        case "pull-projects":
            await pullProjectsFromResume();
            break;
        case "pull-certifications":
            await pullCertificationsFromResume();
            break;
        case "pull-headline":
            await pullHeadlineFromResume();
            break;
        case "pull-experience":
            await pullExperienceFromResume();
            break;
        case "pull-education":
            await pullEducationFromResume();
            break;
        case "pull-tech-stack":
            await pullTechStackFromResume();
            break;
        case "all":
            await pullHeadlineFromResume();
            await pullExperienceFromResume();
            await pullEducationFromResume();
            await pullTechStackFromResume();
            await pullProjectsFromResume();
            await pullCertificationsFromResume();
            break;
        default:
            throw new Error(`Unknown command: ${command}\n${usage}`);
    }
}

main()
    .catch(error => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    })
    .finally(() => {
        prompt?.close();
    });
