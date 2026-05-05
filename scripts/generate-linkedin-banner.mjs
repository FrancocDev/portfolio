import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");

const PROFILE = {
  displayName: "Franco Carrara",
  role: "Full Stack Developer → Product Engineer | Product-Minded | Next.js • NestJS • AWS",
  website: "francoc.dev",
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

async function generateLinkedInBanner() {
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
                      fontSize: "56px",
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
                      fontSize: "24px",
                      fontWeight: 400,
                      lineHeight: 1.4,
                      color: "#a1a1aa",
                      maxWidth: "900px",
                    },
                    children: PROFILE.role,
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
                      fontSize: "20px",
                      fontWeight: 400,
                      color: "#52525b",
                    },
                    children: PROFILE.website,
                  },
                },
              ],
            },
          },
        ],
      },
    },
    { width: 1584, height: 396, fonts }
  );

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 1584 } });
  return resvg.render().asPng();
}

const bannerPng = await generateLinkedInBanner();
fs.writeFileSync(path.join(rootDir, "public", "linkedin-banner.png"), bannerPng);
console.log("Generated public/linkedin-banner.png");
