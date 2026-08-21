import { calculateYearsSince } from "@/lib/utils";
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
I'm a **Full-Stack Engineer** who takes products from architecture and customer needs through deployment. At Crombie, I took **sole technical ownership** of an early-stage B2B SaaS for a US-based client, helped scale core **MRR to more than 6x**, and built a **CRM integration** that established a major new recurring-revenue channel.

I combine product judgment with hands-on engineering across TypeScript, Next.js, NestJS, AWS, APIs, integrations, and applied AI to turn customer problems into **reliable production software**.
 `;
  },
} as const;
