// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import vercel from "@astrojs/vercel";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

import mdx from "@astrojs/mdx";

import ogImages from "./src/integrations/og-images";

// https://astro.build/config
export default defineConfig({
  site: 'https://francoc.dev',
  output: 'server',
  trailingSlash: 'never',
  redirects: {
    '/labs/webhook-replay-lab': '/labs',
  },
  adapter: vercel({
    imageService: true,
  }),
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
  integrations: [
    react(),
    mdx(),
    ogImages(),
    sitemap({
      filter: page =>
        page !== 'https://francoc.dev/api/chat' &&
        !page.includes('/labs'),
    }),
  ],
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
      ],
      external: ["@babel/runtime", "highlight.js"],
    },
  },
});
