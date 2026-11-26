import { calculateYearsSince } from "../utils";
import { PROFILE_TEXT } from "./profile-text";

export const CAREER_START_DATE = "2022-10-01";

export const PROFILE_INFO = {
  ...PROFILE_TEXT,
  logo: "Franco Carrara",
  slogan:
    "Proposal-to-billing products, from architecture to customer impact.",
  displayName: "Franco Carrara",
  email: "me@francoc.dev",
  resumeUrl: "https://rxresu.me/francocdev/franco-carrara-full-stack-engineer",
  get yearsOfExperience() {
    return calculateYearsSince(CAREER_START_DATE);
  },
  get about() {
    return `
I'm a **Full-Stack Engineer** and **Product Engineer** based in Santa Fe, Argentina, working remotely with US clients. Since February 2025 I have had **sole technical ownership** of a proposal-to-billing SaaS for accounting firms at Crombie. From February 2025 to October 2026 the product grew from **6 organizations to more than 100**, and core **MRR grew to more than 6x** its starting level. A **GoHighLevel CRM integration** opened a major new recurring-revenue channel.

I work across TypeScript, Next.js, NestJS, AWS, APIs and integrations, and I use AI in the workflow when it helps ship **reliable production software**.
 `;
  },
} as const;
