import { calculateYearsSince } from "../utils";
import { PROFILE_TEXT } from "./profile-text";

export const CAREER_START_DATE = "2022-10-01";

export const PROFILE_INFO = {
  ...PROFILE_TEXT,
  logo: "Franco Carrara",
  slogan:
    "From commit to customer impact — with code, AI, and product thinking.",
  displayName: "Franco Carrara",
  email: "me@francoc.dev",
  resumeUrl: "https://rxresu.me/francocdev/franco-carrara-full-stack-engineer",
  get yearsOfExperience() {
    return calculateYearsSince(CAREER_START_DATE);
  },
  get about() {
    return `
I'm a **Product Engineer** with a full-stack background. I build and own **B2B SaaS** products end to end: discovery, architecture, **payments and integrations**, APIs, cloud infrastructure, and the **product metrics** that show what to build next.

At Crombie I'm the **sole engineer** on an early-stage B2B SaaS for a US-based client. Core-platform MRR grew 6x in 18 months through my work on **billing, integrations and critical user flows**. I also launched a **GoHighLevel integration** that became a recurring-revenue channel worth **more than 8x the core platform's MRR**, and designed the **event-driven integration engine** that handles $6M+ in yearly payment volume.

I work mainly with TypeScript, NestJS, Next.js, React, PostgreSQL and AWS, and I open products to AI agents through scoped APIs and MCP.
 `;
  },
} as const;
