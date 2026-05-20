// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import vercel from "@astrojs/vercel";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

import mdx from "@astrojs/mdx";

// https://astro.build/config
export default defineConfig({
  site: 'https://francoc.dev',
  output: 'server',
  adapter: vercel(),
  integrations: [react(), mdx(), sitemap()],
  build: {
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: "fix-react-syntax-highlighter-imports",
        enforce: "pre",
        resolveId(source, importer) {
          if (
            importer?.includes("react-syntax-highlighter") &&
            /^highlight\.js\/lib\//.test(source) &&
            !source.endsWith(".js")
          ) {
            return this.resolve(source + ".js", importer, { skipSelf: true });
          }
        },
      },
    ],
    ssr: {
      noExternal: [
        "@francocdev/ai-chat-widget",
        "react-syntax-highlighter",
        "highlight.js",
      ],
    },
  },
});