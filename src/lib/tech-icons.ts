import type { ComponentType, SVGProps } from "react";
import { createElement } from "react";
import * as Svgl from "@ridemountainpig/svgl-react";
import { createThemedSvglIcon } from "@/components/ui/svgl-icon";
import { Pencil } from "lucide-react";

// Simple Icons (brand icons not in SVGL)
import {
  siZapier,
  siOpenapiinitiative,
  siGithubactions,
  siQuickbooks,
} from "simple-icons";

/** Convert a simple-icons icon to a React SVG component */
function simpleIconToComponent(
  icon: { title: string; hex: string; path: string }
): ComponentType<SVGProps<SVGSVGElement>> {
  return function SimpleIconComponent(props: SVGProps<SVGSVGElement>) {
    return createElement(
      "svg",
      {
        role: "img",
        viewBox: "0 0 24 24",
        xmlns: "http://www.w3.org/2000/svg",
        fill: `#${icon.hex}`,
        ...props,
      },
      createElement("title", null, icon.title),
      createElement("path", { d: icon.path })
    );
  };
}

const SimpleZapier = simpleIconToComponent(siZapier);
const SimpleOpenAPI = simpleIconToComponent(siOpenapiinitiative);
const SimpleCI = simpleIconToComponent(siGithubactions);
const SimpleQuickBooks = simpleIconToComponent(siQuickbooks);

// Fallback: developer-icons for any tech not covered by SVGL
import {
  AWS,
  Astro,
  CSS3 as DevCSS3,
  Cloudflare,
  CPlusPlus,
  ExpressJsDark,
  Git,
  GitHubDark,
  HTML5,
  JavaScript,
  MaterialUI,
  NestJS,
  NextJs,
  NodeJs,
  PHP,
  PostgreSQL,
  React as DevReact,
  ShadcnUI,
  TailwindCSS,
  TypeScript,
} from "developer-icons";

// ─── Themed SVGL wrappers (light + dark variants) ─────────────────────

const SvglAstro = createThemedSvglIcon(Svgl.AstroLight, Svgl.AstroDark);
const SvglAWS = createThemedSvglIcon(
  Svgl.AmazonWebServicesLight,
  Svgl.AmazonWebServicesDark
);
const SvglBetterAuth = createThemedSvglIcon(
  Svgl.BetterAuthLight,
  Svgl.BetterAuthDark
);
const SvglCursor = createThemedSvglIcon(Svgl.CursorLight, Svgl.CursorDark);
const SvglExpressjs = createThemedSvglIcon(
  Svgl.ExpressjsLight,
  Svgl.ExpressjsDark
);
const SvglGitHub = createThemedSvglIcon(Svgl.GitHubLight, Svgl.GitHubDark);
const SvglOpenCode = createThemedSvglIcon(
  Svgl.OpenCodeLight,
  Svgl.OpenCodeDark
);
const SvglPHP = createThemedSvglIcon(Svgl.PhpLight, Svgl.PhpDark);
const SvglReact = createThemedSvglIcon(Svgl.ReactLight, Svgl.ReactDark);
const SvglShadcnUi = createThemedSvglIcon(
  Svgl.ShadcnUiLight,
  Svgl.ShadcnUiDark
);
const SvglVercel = createThemedSvglIcon(Svgl.VercelLight, Svgl.VercelDark);
const SvglMCP = createThemedSvglIcon(
  Svgl.ModelContextProtocolLight,
  Svgl.ModelContextProtocolDark
);

// ─── Primary icon map: SVGL logos ──────────────────────────────────────

export const TECH_ICON_MAP: Record<
  string,
  ComponentType<SVGProps<SVGSVGElement>>
> = {
  // Themed icons
  Astro: SvglAstro,
  AWS: SvglAWS,
  "Better Auth": SvglBetterAuth,
  Cursor: SvglCursor,
  "Express.js": SvglExpressjs,
  GitHub: SvglGitHub,
  "Model Context Protocol (MCP)": SvglMCP,
  OpenCode: SvglOpenCode,
  PHP: SvglPHP,
  React: SvglReact,
  shadcn: SvglShadcnUi,
  Vercel: SvglVercel,
  "Vercel AI SDK": SvglVercel,

  // Single icons (no light/dark variants)
  Appwrite: Svgl.Appwrite,
  "CI/CD": SimpleCI,
  Claude: Svgl.ClaudeAI,
  "Claude Code": Svgl.ClaudeAI,
  Cloudflare: Svgl.Cloudflare,
  Convex: Svgl.Convex,
  CSS3: Svgl.CSSNew,
  Discord: Svgl.Discord,
  Docker: Svgl.Docker,
  Excalidraw: Pencil,
  GCP: Svgl.GoogleCloud,
  Git: Svgl.Git,
  Hono: Svgl.Hono,
  HTML5: Svgl.HTML5,
  JavaScript: Svgl.JavaScript,
  Linear: Svgl.Linear,
  "Material UI": Svgl.MaterialUI,
  NestJS: Svgl.NestJS,
  "Next.js": Svgl.Nextjs,
  "Node.js": Svgl.Nodejs,
  Notion: Svgl.Notion,
  "Notion Calendar": Svgl.Notion,
  OpenAPI: SimpleOpenAPI,
  PostgreSQL: Svgl.PostgreSQL,
  "QuickBooks API": SimpleQuickBooks,
  Slack: Svgl.Slack,
  Stripe: Svgl.Stripe,
  Supabase: Svgl.Supabase,
  "Tailwind CSS": Svgl.TailwindCSS,
  TypeScript: Svgl.TypeScript,
  Zapier: SimpleZapier,
};

// ─── Fallback map: developer-icons ─────────────────────────────────────

const FALLBACK_ICON_MAP: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  CSS3: DevCSS3,
  HTML5,
  JavaScript,
  PHP,
  TypeScript,
  Astro,
  "C++": CPlusPlus,
  "Material UI": MaterialUI,
  "Next.js": NextJs,
  React: DevReact,
  shadcn: ShadcnUI,
  "Tailwind CSS": TailwindCSS,
  "Express.js": ExpressJsDark,
  NestJS,
  "Node.js": NodeJs,
  PostgreSQL,
  AWS,
  Cloudflare,
  Git,
  GitHub: GitHubDark,
};

export function getTechIcon(
  title: string
): ComponentType<SVGProps<SVGSVGElement>> | undefined {
  return TECH_ICON_MAP[title] ?? FALLBACK_ICON_MAP[title] ?? undefined;
}
