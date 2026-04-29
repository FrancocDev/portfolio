import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");

const PROFILE = {
  displayName: "Franco Carrara",
  role: "Full Stack Developer | Product Engineer | Next.js • NestJS • AWS | AI-Augmented | 566%+ MRR",
};

const fonts = [
  {
    name: "Geist Sans",
    data: fs.readFileSync(path.join(rootDir, "public", "fonts", "geist-sans-latin-400-normal.woff")),
    weight: 400,
    style: "normal",
  },
  {
    name: "Geist Sans",
    data: fs.readFileSync(path.join(rootDir, "public", "fonts", "geist-sans-latin-700-normal.woff")),
    weight: 700,
    style: "normal",
  },
];

async function generateOgImage(title = "") {
  const showContext = title && title !== PROFILE.displayName;

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          flexDirection: "column",
          width: "1200px",
          height: "630px",
          backgroundColor: "#09090b",
          color: "#fafafa",
          fontFamily: "Geist Sans",
          padding: "60px",
          position: "relative",
          overflow: "hidden",
        },
        children: [
          {
            type: "div",
            props: {
              style: {
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "6px",
                background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
              },
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                flex: 1,
                gap: "24px",
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "80px",
                      fontWeight: 700,
                      lineHeight: 1.1,
                      letterSpacing: "-0.02em",
                      color: "#fafafa",
                    },
                    children: PROFILE.displayName,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "32px",
                      fontWeight: 400,
                      lineHeight: 1.4,
                      color: "#a1a1aa",
                      maxWidth: "1000px",
                    },
                    children: PROFILE.role,
                  },
                },
                ...(showContext
                  ? [
                      {
                        type: "div",
                        props: {
                          style: {
                            marginTop: "20px",
                            padding: "20px 28px",
                            backgroundColor: "#18181b",
                            borderRadius: "12px",
                            border: "1px solid #27272a",
                            fontSize: "28px",
                            fontWeight: 400,
                            color: "#e4e4e7",
                            maxWidth: "1000px",
                            lineHeight: 1.3,
                          },
                          children: title,
                        },
                      },
                    ]
                  : []),
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                marginTop: "auto",
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "24px",
                      fontWeight: 400,
                      color: "#52525b",
                    },
                    children: "francoc.dev",
                  },
                },
              ],
            },
          },
        ],
      },
    },
    { width: 1200, height: 630, fonts }
  );

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } });
  return resvg.render().asPng();
}

// Generate default OG image
const defaultPng = await generateOgImage("");
fs.writeFileSync(path.join(rootDir, "public", "og.png"), defaultPng);
console.log("Generated public/og.png");

// Generate contextual OG images for content
import matter from "gray-matter";

async function generateForDir(dir, outDirPrefix) {
  const dirPath = path.join(rootDir, "src", "data", dir);
  if (!fs.existsSync(dirPath)) return;

  const files = fs.readdirSync(dirPath).filter(f => f.endsWith(".mdx") || f.endsWith(".md"));

  for (const file of files) {
    const content = fs.readFileSync(path.join(dirPath, file), "utf-8");
    const { data } = matter(content);
    const title = data.name || data.title || "";
    if (!title) continue;

    const id = path.basename(file, path.extname(file));
    const outPath = path.join(rootDir, "public", outDirPrefix, `${id}.png`);

    // Skip if image already exists (manual override)
    if (fs.existsSync(outPath)) {
      console.log(`Skipped ${outPath} (already exists)`);
      continue;
    }

    const png = await generateOgImage(title);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, png);
    console.log(`Generated ${outPath}`);
  }
}

await generateForDir("projects", "og-images/projects");
await generateForDir("blog", "og-images/articles");
await generateForDir("certifications", "og-images/certifications");

console.log("All OG images generated.");
