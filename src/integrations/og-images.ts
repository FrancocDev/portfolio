import type { AstroIntegration } from "astro";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const PROFILE_OG = {
  displayName: "Franco Carrara",
  role: "Full-Stack Engineer | Product Engineering & Applied AI",
};

const PROFILE_BANNER = {
  displayName: "Franco Carrara",
  role: "Full Stack Developer → Product Engineer | Product-Minded | Next.js • NestJS • AWS",
  website: "francoc.dev",
};

type FontStyle = "normal" | "italic";

type OgContent = {
  title: string;
  description?: string;
  category?: string;
};

function loadFonts(rootDir: string): any[] {
  return [
    {
      name: "Geist Sans",
      data: fs.readFileSync(
        path.join(
          rootDir,
          "public",
          "fonts",
          "geist-sans-latin-400-normal.woff"
        )
      ),
      weight: 400,
      style: "normal" as FontStyle,
    },
    {
      name: "Geist Sans",
      data: fs.readFileSync(
        path.join(
          rootDir,
          "public",
          "fonts",
          "geist-sans-latin-700-normal.woff"
        )
      ),
      weight: 700,
      style: "normal" as FontStyle,
    },
  ];
}

async function generateOgImage(
  rootDir: string,
  content?: OgContent
): Promise<Buffer> {
  const isDefault = !content;
  const eyebrow = content?.category
    ? `${content.category} case study`
    : "Product engineering portfolio";
  const title = content?.title ?? PROFILE_OG.displayName;
  const description = content?.description ?? PROFILE_OG.role;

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
                gap: "16px",
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "24px",
                      fontWeight: 700,
                      lineHeight: 1.1,
                      letterSpacing: "-0.02em",
                      color: "#fafafa",
                    },
                    children: eyebrow.toUpperCase(),
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: isDefault ? "80px" : "48px",
                      fontWeight: 700,
                      lineHeight: 1.08,
                      letterSpacing: "-0.02em",
                      color: "#fafafa",
                      maxWidth: "1000px",
                    },
                    children: title,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "22px",
                      fontWeight: 400,
                      lineHeight: 1.35,
                      color: "#a1a1aa",
                      maxWidth: "940px",
                    },
                    children: description,
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                justifyContent: "space-between",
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
                    children: "Product Engineering & Applied AI",
                  },
                },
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
    } as any,
    { width: 1200, height: 630, fonts: loadFonts(rootDir) }
  );

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } });
  return resvg.render().asPng();
}

async function generateLinkedInBanner(rootDir: string): Promise<Buffer> {
  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          flexDirection: "column",
          width: "1584px",
          height: "396px",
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
                gap: "16px",
                paddingLeft: "300px",
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "72px",
                      fontWeight: 700,
                      lineHeight: 1.1,
                      letterSpacing: "-0.02em",
                      color: "#fafafa",
                    },
                    children: PROFILE_BANNER.displayName,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: {
                      fontSize: "24px",
                      fontWeight: 400,
                      lineHeight: 1.4,
                      color: "#a1a1aa",
                      maxWidth: "900px",
                    },
                    children: PROFILE_BANNER.role,
                  },
                },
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
                      fontSize: "32px",
                      fontWeight: 400,
                      color: "#52525b",
                    },
                    children: PROFILE_BANNER.website,
                  },
                },
              ],
            },
          },
        ],
      },
    } as any,
    { width: 1584, height: 396, fonts: loadFonts(rootDir) }
  );

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1584 } });
  return resvg.render().asPng();
}

async function generateForDir(
  rootDir: string,
  dir: string,
  outDirPrefix: string
): Promise<void> {
  const dirPath = path.join(rootDir, "src", "data", dir);
  if (!fs.existsSync(dirPath)) return;

  const files = fs
    .readdirSync(dirPath)
    .filter(f => f.endsWith(".mdx") || f.endsWith(".md"));

  for (const file of files) {
    const content = fs.readFileSync(path.join(dirPath, file), "utf-8");
    const { data } = matter(content);
    const metadata = data as {
      name?: string;
      title?: string;
      description?: string;
      category?: string;
      image?: string;
    };
    const title = metadata.name || metadata.title || "";
    if (!title) continue;

    // A frontmatter image is an explicit manual override; generated images are
    // otherwise rebuilt from current content on every build.
    if (metadata.image) continue;

    const id = path.basename(file, path.extname(file));
    const outPath = path.join(rootDir, "public", outDirPrefix, `${id}.png`);

    const png = await generateOgImage(rootDir, {
      title,
      description: metadata.description,
      category: metadata.category ?? dir,
    });
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, png);
    console.log(`Generated ${outPath}`);
  }
}

export default function ogImagesIntegration(): AstroIntegration {
  return {
    name: "og-images",
    hooks: {
      "astro:build:start": async () => {
        const rootDir = process.cwd();

        // Generate LinkedIn banner first (matches original build script order)
        const bannerPng = await generateLinkedInBanner(rootDir);
        const bannerPath = path.join(rootDir, "public", "linkedin-banner.png");
        fs.writeFileSync(bannerPath, bannerPng);
        console.log(`Generated ${bannerPath}`);

        // Generate default OG image
        const defaultPng = await generateOgImage(rootDir);
        const defaultPath = path.join(rootDir, "public", "og.png");
        fs.writeFileSync(defaultPath, defaultPng);
        console.log(`Generated ${defaultPath}`);

        // Generate contextual OG images for content
        await generateForDir(rootDir, "projects", "og-images/projects");
        await generateForDir(rootDir, "blog", "og-images/articles");
        await generateForDir(
          rootDir,
          "certifications",
          "og-images/certifications"
        );

        console.log("All OG images generated.");
      },
    },
  };
}
