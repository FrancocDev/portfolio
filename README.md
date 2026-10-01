# Minimalistic Portfolio Website

![Screenshot](./public/screenshot-dark.png)

## Overview

This is a sleek, modern, and highly customizable portfolio template built using **Astro**. Designed with performance, accessibility, and SEO in mind, it offers a clean and minimalistic experience while providing all the essential features needed for a professional online presence.

## Features

- 🌙 **Light & Dark Mode** – Seamlessly switch between themes.
- 📱 **Mobile-Friendly** – Fully responsive design.
- 📖 **Blog Section** – Supports **MDX** with automatic table of contents (TOC).
- 🏷️ **Categorized Articles** – Filter posts by series or category.
- 🚀 **Projects Showcase** – Detailed overview of projects with images and descriptions.
- 🤖 **AI Chat Assistant** – Answers visitor questions about experience, skills, and projects.
- 🖼️ **SEO & Open Graph** – Optimized metadata and dynamic OG images.
- 🎨 **Sleek & Modern Design** – Crafted with a focus on simplicity and elegance.

## Tech Stack

Built using the following technologies:

- **Astro** – Content-driven web framework; pages are prerendered with serverless API routes on Vercel.
- **TailwindCSS** – Highly customizable utility-first CSS framework.
- **TypeScript** – Strict type safety for maintainability.
- **Prettier + ESLint** – Code formatting and linting.
- **Vitest** – Unit tests for core library logic.

## How to Use

Customization is simple and straightforward:

- All customizable data (name, links, content, etc.) is stored in `lib/constants/` dir.
- Images can be replaced in the `public` folder.
- OG images for articles, projects, and certifications are generated at build time into `public/og-images/`.
- Theming follows **shadcn's** color palette and can be easily tweaked.

## Development

Requires Node.js 22 (see `.nvmrc`). Dependencies are managed with **Bun**.

```sh
bun install
bun run dev        # local dev server
bun run lint       # eslint
bun run typecheck  # astro check
bun run test       # vitest
bun run build      # production build
```

## CV Sync Commands

This portfolio includes a sync script where rxresu.me is the source of truth and local files are pulled from your resume.

1. Copy `.env.example` into `.env` and set:
   - `RXRESUME_RESUME_ID`
   - `RXRESUME_API_KEY`
   - `RXRESUME_BASE_URL` (optional)
2. Run commands with `bun`:
   - `bun run sync:headline`: Pull profile headline from rxresu.me into `src/lib/constants/profile.ts`.
   - `bun run sync:experience`: Pull experience section from rxresu.me into `src/lib/constants/experience.ts`.
   - `bun run sync:tech-stack`: Pull categorized skills from rxresu.me into `src/lib/constants/tech-stack.ts`.
   - `bun run sync:projects`: Pull projects from rxresu.me into `src/data/projects/`.
   - `bun run sync:certifications`: Pull certifications from rxresu.me and generate one `.mdx` file per certificate in `src/data/certifications/`.
   - `bun run sync:all`: Pull headline, experience, tech stack, projects, and certifications.

### Safe Sync Behavior

- If a local file exists but the resume version changed, the script asks before overwriting.
- If a local file does not exist in the resume, the script asks before deleting.
- Use `-- --yes` to auto-confirm prompts when needed.

### Tag and Score Rules

- Project tags are auto-generated from project technologies and description keywords.
- Certification tags are auto-generated from certificate title and issuer.
- Certification `score` is `7` when the cert is displayed in rxresu.me and `3` when hidden.
- Certification `relevance` is calculated using date recency plus score.

## Contribute & Support

Love the project? Give it a ⭐ on GitHub! Contributions are always welcome—whether it's fixing a bug, adding a new feature, or even correcting a small typo.

---

Built with ❤️ using **Astro**.

## LLM-readable portfolio

`/llms.txt` provides a concise public-content index; `/llm.txt` serves the same
index as a compatibility spelling. `/llms-full.txt` adds professional experience
and published plain-Markdown articles. These endpoints are prerendered during
`bun run build`, using the same content collections as the website. Blog drafts
are excluded. MDX entries expose metadata and canonical links, not executable
imports or components. Article bodies retain their Markdown and code examples, with canonical source URLs.
The shared SEO head advertises `/llms.txt` with `rel="describedby"`.

Update the existing profile/experience constants or content collections rather
than editing generated text. No private resume service, API credentials, or
external account content is read. These resources supplement normal HTML,
robots.txt, and sitemaps; they do not guarantee crawler support or rankings.
