import type { AstroIntegration, AstroIntegrationLogger } from "astro";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

import { PROFILE_TEXT } from "../lib/constants/profile-text";
import { SITE } from "../lib/config";

const PROFILE_OG = {
  displayName: PROFILE_TEXT.displayName,
  role: PROFILE_TEXT.role,
};

const PROFILE_BANNER = {
  displayName: PROFILE_TEXT.displayName,
  role: PROFILE_TEXT.bannerTagline,
  website: new URL(SITE.url).host,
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

const GENERATED_OG_DIRS = [
  "og-images/projects",
  "og-images/articles",
  "og-images/certifications",
];

/**
 * Remove previously generated PNGs so entries that disappear or become
 * hidden do not leave stale images behind. Manual assets in other formats
 * are left untouched.
 */
function cleanGeneratedImages(rootDir: string): void {
  for (const dir of GENERATED_OG_DIRS) {
    const dirPath = path.join(rootDir, "public", dir);
    if (!fs.existsSync(dirPath)) continue;
    for (const file of fs.readdirSync(dirPath)) {
      if (file.endsWith(".png")) {
        fs.unlinkSync(path.join(dirPath, file));
      }
    }
  }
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

interface GenerateForDirOptions {
  /** Filename filter mirroring the content collection glob. */
  filePattern?: RegExp;
  /** Skip files whose frontmatter hides them from the site. */
  isHidden?: (metadata: Record<string, unknown>) => boolean;
}

async function generateForDir(
  rootDir: string,
  dir: string,
  outDirPrefix: string,
  logger: AstroIntegrationLogger,
  options: GenerateForDirOptions = {}
): Promise<void> {
  const dirPath = path.join(rootDir, "src", "data", dir);
  if (!fs.existsSync(dirPath)) return;

  const files = fs
    .readdirSync(dirPath)
    .filter(f => f.endsWith(".mdx") || f.endsWith(".md"))
    .filter(f => !options.filePattern || options.filePattern.test(f));

  for (const file of files) {
    const content = fs.readFileSync(path.join(dirPath, file), "utf-8");
    const { data } = matter(content);
    const metadata = data as {
      name?: string;
      title?: string;
      description?: string;
      category?: string;
      image?: string;
      display?: boolean;
    };

    if (options.isHidden?.(metadata as Record<string, unknown>)) continue;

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
    logger.info(`Generated ${outPath}`);
  }
}

export default function ogImagesIntegration(): AstroIntegration {
  return {
    name: "og-images",
    hooks: {
      "astro:build:start": async ({ logger }) => {
        const rootDir = process.cwd();

        cleanGeneratedImages(rootDir);

        // Generate LinkedIn banner first (matches original build script order)
        const bannerPng = await generateLinkedInBanner(rootDir);
        const bannerPath = path.join(rootDir, "public", "linkedin-banner.png");
        fs.writeFileSync(bannerPath, bannerPng);
        logger.info(`Generated ${bannerPath}`);

        // Generate default OG image
        const defaultPng = await generateOgImage(rootDir);
        const defaultPath = path.join(rootDir, "public", "og.png");
        fs.writeFileSync(defaultPath, defaultPng);
        logger.info(`Generated ${defaultPath}`);

        // Generate contextual OG images for content, mirroring the
        // collection filters so hidden or unpublished entries are skipped.
        await generateForDir(rootDir, "projects", "og-images/projects", logger);
        await generateForDir(rootDir, "blog", "og-images/articles", logger, {
          filePattern: /^[0-9][0-9]-.*\.(md|mdx)$/,
        });
        await generateForDir(
          rootDir,
          "certifications",
          "og-images/certifications",
          logger,
          {
            isHidden: metadata => metadata.display === false,
          }
        );

        logger.info("All OG images generated.");
      },
    },
  };
}
