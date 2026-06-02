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
  adapter: vercel(),
  integrations: [react(), mdx(), ogImages(), sitemap({
    filter: (page) =>
      page !== 'https://francoc.dev/api/chat' &&
      !page.startsWith('https://francoc.dev/articles/'),
  })],
  build: {
    inlineStylesheets: 'always',
  },
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      noExternal: ["@francocdev/ai-chat-widget"],
      external: ["@babel/runtime", "highlight.js"],
    },
  },
});
