// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import vercel from "@astrojs/vercel";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

import mdx from "@astrojs/mdx";

import ogImages from "./src/integrations/og-images";

const ssrNoExternal = ["@francocdev/ai-chat-widget", "react-syntax-highlighter"];
const ssrExternal = ["@babel/runtime", "highlight.js"];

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
      noExternal: ssrNoExternal,
      external: ssrExternal,
    },
    // Astro 7 prerenders static routes in a separate Vite environment that
    // does not inherit `vite.ssr`, so repeat the resolve rules there.
    environments: {
      prerender: {
        resolve: {
          noExternal: ssrNoExternal,
          external: ssrExternal,
        },
      },
    },
  },
});
