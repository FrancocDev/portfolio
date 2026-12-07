# francoc.dev

Source code for [francoc.dev](https://francoc.dev), the personal portfolio of Franco Carrara, full-stack developer.

The site covers experience, projects, certifications, articles, small experimental "labs", and an AI chat assistant that answers questions about Franco's work.

## Stack

- [Astro 7](https://astro.build) with `output: "server"` and the [`@astrojs/vercel`](https://docs.astro.build/en/guides/integrations-guide/vercel/) adapter. Content pages are prerendered; API routes run as Vercel functions.
- React 19 for interactive islands (command palette, contact form, chat widget).
- Tailwind CSS 4 with `@tailwindcss/typography`.
- MDX and Astro content collections for articles, projects, certifications, labs, and the tech stack.
- TypeScript, ESLint, Prettier, and Vitest.
- [Bun](https://bun.sh) as the package manager and script runner, on Node.js 22.

## Features

- Light and dark theme.
- Articles with table of contents, reading time, and view counts from a self-hosted Umami instance.
- Project, certification, lab, and tech stack pages generated from content collections.
- Open Graph images generated at build time (`src/integrations/og-images.ts`).
- AI chat assistant (`/api/chat`) built on [`@francocdev/ai-chat-widget`](https://www.npmjs.com/package/@francocdev/ai-chat-widget), with per-IP rate limiting through Upstash Redis.
- Contact form through Web3Forms.
- Machine-readable endpoints: `/llms.txt`, `/llm.txt`, `/llms-full.txt`, `/search-index.json`, `/api/search`, and `/.well-known/search`.
- Sitemap and `robots.txt`.

## Getting started

Requirements: Node.js 22 (see `.nvmrc`) and Bun.

```sh
bun install
cp .env.example .env   # optional: only needed for the chat, contact form, rate limiting and CV sync
bun run dev
```

The dev server runs at `http://localhost:4321`. The pages render without any environment variables; the chat, contact form, rate limiting and CV sync need the keys below.

## Environment variables

All variables are listed in [`.env.example`](./.env.example). Never commit a real `.env` file; it is already in `.gitignore`.

| Variable | Used for |
| --- | --- |
| `GROQ_API_KEY` | AI chat assistant |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limiting for API routes |
| `PUBLIC_WEB3FORMS_ACCESS_KEY` | Contact form (public by design) |
| `RXRESUME_BASE_URL`, `RXRESUME_RESUME_ID`, `RXRESUME_API_KEY` | CV sync scripts and the resume PDF workflow |
| `TYPESAFE_API_KEY` | Optional, for one of the labs |

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the local dev server |
| `bun run build` | Sync content collections and build for production |
| `bun run preview` | Preview the production build locally |
| `bun run lint` / `bun run lint:fix` | Run ESLint |
| `bun run typecheck` | Run `astro check` |
| `bun run test` | Run the Vitest suite |
| `bun run format` / `bun run format:check` | Run Prettier |
| `bun run sync:all` | Pull headline, experience, tech stack, projects and certifications from Reactive Resume |

The individual sync commands are `sync:headline`, `sync:experience`, `sync:tech-stack`, `sync:projects`, and `sync:certifications`. [Reactive Resume](https://rxresu.me) is the source of truth for that data. The script asks before overwriting or deleting local files; pass `-- --yes` to confirm automatically.

## Project structure

```text
src/
  components/     Astro and React components
  data/           Content collections (blog, projects, certifications, labs, techs, tools, open-source)
  integrations/   Build-time Open Graph image generation
  layouts/        Page, article and project layouts
  lib/            Profile constants, search, rate limiting, helpers and their tests
  pages/          Routes, including api/ and the llms*.txt endpoints
  styles/         Global styles
public/           Static assets, fonts and the resume PDF
scripts/          CV sync and verification scripts
```

Profile data (name, links, experience, education, testimonials) lives in `src/lib/constants/`.

## CI and deployment

- **Quality** (`.github/workflows/quality.yml`) runs lint, typecheck, tests and a production build on every pull request and on every push to `main`.
- **Update Resume PDF** (`.github/workflows/update-resume.yml`) runs every six hours, downloads the latest resume PDF from Reactive Resume, and commits it to `public/` when it changes.
- The site deploys to [Vercel](https://vercel.com) through its Git integration: `main` goes to production and pull requests get preview deployments.

## Contributing

This is a personal site, so outside contributions are not expected. If you spot a bug or a typo, feel free to open an issue.

## License

No license is granted. The code and content (text, photos, resume) are © Franco Carrara, all rights reserved. You are welcome to read the code and take ideas from it.
