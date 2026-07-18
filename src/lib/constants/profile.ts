import { calculateYearsSince } from "@/lib/utils";

export const CAREER_START_DATE = "2022-10-01";

export const PROFILE_INFO = {
  role: "Full Stack Developer → Product Engineer | Product-Minded | Next.js • NestJS • AWS",
  logo: "Franco Carrara",
  slogan:
    "From commit to customer impact — with code, AI, and product thinking.",
  displayName: "Franco Carrara",
  email: "me@francoc.dev",
  resumeUrl: "https://rxresu.me/francocdev/en",
  get yearsOfExperience() {
    return calculateYearsSince(CAREER_START_DATE);
  },
  get about() {
    const years = this.yearsOfExperience;
    return `
I'm a **Product-minded Full Stack Developer** with **${years}+ years of professional experience**. At Crombie, I inherited an early-stage B2B MVP as the **sole developer**, stabilized critical user flows, and shipped features — including QuickBooks integrations and billing optimizations — that contributed to a **566% MRR increase**.

I'm **Anthropic-certified** in applied AI development and ship AI-powered features in side projects alongside my core work.

My background blends **Computer Engineering** (3 years) with an **Associate Degree in Applied Computer Science** — giving me the analytical depth to architect systems and the pragmatic focus to ship.

I'm looking for **Full Stack** or **Product Engineer** roles where I can **own features end-to-end**, from architecture to customer impact.
 `;
  },
} as const;
