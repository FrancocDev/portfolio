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

export type TechCategory = "Languages" | "Frontend" | "Backend" | "Databases" | "Cloud & Hosting" | "Auth & Services" | "Developer Tools";

export interface Tech {
  title: string;
  icon: ComponentType | object;
  category: TechCategory;
}

export const TECH_STACK: Tech[] = [
  {
    title: "CSS3",
    icon: CSS3,
    category: "Languages",
  },
  {
    title: "HTML5",
    icon: HTML5,
    category: "Languages",
  },
  {
    title: "JavaScript",
    icon: JavaScript,
    category: "Languages",
  },
  {
    title: "PHP",
    icon: PHP,
    category: "Languages",
  },
  {
    title: "TypeScript",
    icon: TypeScript,
    category: "Languages",
  },
  {
    title: "Astro",
    icon: Astro,
    category: "Frontend",
  },
  {
    title: "Material UI",
    icon: MaterialUI,
    category: "Frontend",
  },
  {
    title: "Next.js",
    icon: NextJs,
    category: "Frontend",
  },
  {
    title: "React",
    icon: React,
    category: "Frontend",
  },
  {
    title: "shadcn",
    icon: ShadcnUI,
    category: "Frontend",
  },
  {
    title: "Tailwind CSS",
    icon: TailwindCSS,
    category: "Frontend",
  },
  {
    title: "Express.js",
    icon: ExpressJsDark,
    category: "Backend",
  },
  {
    title: "Hono",
    icon: HonoIcon,
    category: "Backend",
  },
  {
    title: "NestJS",
    icon: NestJS,
    category: "Backend",
  },
  {
    title: "Node.js",
    icon: NodeJs,
    category: "Backend",
  },
  {
    title: "PostgreSQL",
    icon: PostgreSQL,
    category: "Databases",
  },
  {
    title: "AWS",
    icon: AWS,
    category: "Cloud & Hosting",
  },
  {
    title: "Cloudflare",
    icon: Cloudflare,
    category: "Cloud & Hosting",
  },
  {
    title: "Vercel",
    icon: VercelIcon,
    category: "Cloud & Hosting",
  },
  {
    title: "Better Auth",
    icon: BetterAuthIcon,
    category: "Auth & Services",
  },
  {
    title: "Stripe",
    icon: StripeIcon,
    category: "Auth & Services",
  },
  {
    title: "Claude Code",
    icon: ClaudeCodeIcon,
    category: "Developer Tools",
  },
  {
    title: "Cursor",
    icon: CursorIcon,
    category: "Developer Tools",
  },
  {
    title: "Git",
    icon: Git,
    category: "Developer Tools",
  },
  {
    title: "GitHub",
    icon: GitHubDark,
    category: "Developer Tools",
  },
];
