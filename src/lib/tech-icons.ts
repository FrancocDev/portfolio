import {
  AWS,
  Astro,
  CSS3,
  Cloudflare,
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
  React,
  ShadcnUI,
  TailwindCSS,
  TypeScript,
} from "developer-icons";
import type { ComponentType } from "react";
import BetterAuthIcon from "@/components/ui/icons/better-auth.astro";
import ClaudeCodeIcon from "@/components/ui/icons/claude-code.astro";
import CursorIcon from "@/components/ui/icons/cursor.astro";
import HonoIcon from "@/components/ui/icons/hono.astro";
import StripeIcon from "@/components/ui/icons/stripe.astro";
import VercelIcon from "@/components/ui/icons/vercel.astro";

export const TECH_ICON_MAP: Record<string, ComponentType | object> = {
  CSS3,
  HTML5,
  JavaScript,
  PHP,
  TypeScript,
  Astro,
  "Material UI": MaterialUI,
  "Next.js": NextJs,
  React,
  shadcn: ShadcnUI,
  "Tailwind CSS": TailwindCSS,
  "Express.js": ExpressJsDark,
  Hono: HonoIcon,
  NestJS,
  "Node.js": NodeJs,
  PostgreSQL,
  AWS,
  Cloudflare,
  Vercel: VercelIcon,
  "Better Auth": BetterAuthIcon,
  Stripe: StripeIcon,
  "Claude Code": ClaudeCodeIcon,
  Cursor: CursorIcon,
  Git,
  GitHub: GitHubDark,
};

export function getTechIcon(title: string): ComponentType | object | undefined {
  return TECH_ICON_MAP[title];
}
