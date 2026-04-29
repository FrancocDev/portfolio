import type { APIRoute } from "astro";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import fs from "fs";
import path from "path";
import { PROFILE_INFO } from "@/lib/constants/profile";

export const prerender = false;

const geistSansPath = (weight: string) =>
  path.join(
    process.cwd(),
    "node_modules",
    "@fontsource",
    "geist-sans",
    "files",
    `geist-sans-latin-${weight}-normal.woff`,
  );

const getFonts = () => {
  return [
    {
      name: "Geist Sans",
      data: fs.readFileSync(geistSansPath("400")),
      weight: 400,
      style: "normal",
    },
    {
      name: "Geist Sans",
      data: fs.readFileSync(geistSansPath("700")),
      weight: 700,
      style: "normal",
    },
  ];
};

export const GET: APIRoute = async ({ url }) => {
  const title = url.searchParams.get("title") || "";

  const fonts = getFonts();

  const showContext = title && title !== PROFILE_INFO.displayName;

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
                    children: PROFILE_INFO.displayName,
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
                    children: PROFILE_INFO.role,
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
    {
      width: 1200,
      height: 630,
      fonts,
    },
  );

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: "width",
      value: 1200,
    },
  });

  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  return new Response(pngBuffer, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
};
