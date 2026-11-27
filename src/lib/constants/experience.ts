import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Engineer",
        year: "02.2025 - Present",
        description: `
- ♦ Sole engineer on an early-stage B2B SaaS (proposal-to-billing) for a US-based client — I own discovery, prioritization, architecture, implementation, and deployment, working directly with the client.
- ♦ Grew core-platform **MRR more than 6x over 18 months** through product work on billing, integrations, and critical user flows.
- ♦ Launched a native **GoHighLevel** integration that became a recurring-revenue channel worth **more than 8x the core platform's MRR**.
- ♦ Designed an **event-driven integration engine** (domain events + provider listeners) powering **Stripe, QuickBooks, Xero, GoHighLevel, Karbon, Zapier, and outbound webhooks**, with idempotent sync and payment reconciliation — **$6M+ in payment volume over the last 12 months**.
- ♦ Opened the platform to partners and **AI agents** through **permission-scoped API keys**, a REST + OpenAPI surface, and an **MCP server exposing existing operations as tools** on the same NestJS service layer, under the same permissions as REST.
- ♦ Redesigned authorization for a multi-tenant SaaS: organization-level **RBAC**, time-boxed **Super Admin support access**, and **MFA** (TOTP, email OTP, backup codes) on **Amazon Cognito**.
- ♦ Instrumented product analytics with **Mixpanel** (event tracking, dashboards, funnels) and used it to stabilize critical flows and prioritize the roadmap.
            `,
        skills: [
          "TypeScript",
          "AWS",
          "Amazon Cognito",
          "NestJS",
          "Next.js",
          "PostgreSQL",
          "Prisma",
          "MCP",
          "Mixpanel",
          "Xero API",
          "OpenAPI",
          "QuickBooks API",
          "Zapier",
          "GoHighLevel CRM",
          "Karbon",
          "Stripe",
          "Stripe Connect",
        ],
      },
      {
        title: "Full-Stack Developer (Internship)",
        year: "08.2024 - 01.2025",
        description: `
- ♦ Architected a custom multi-domain architecture using Next.js and GCP, allowing independent portals on shared infrastructure.
- ♦ Automated CI/CD pipelines for containerized (Docker) deployments.
- ♦ Built and operated high-concurrency NestJS services on AWS with auto-scaling and idempotent actions.
            `,
        skills: ["TypeScript", "AWS", "CI/CD", "Docker", "GCP", "NestJS", "Next.js"],
      },
    ],
  },

  {
    company: "Tecnosan",
    positions: [
      {
        title: "Full-Stack Developer",
        year: "10.2022 – 07.2024",
        description: `
- ♦ Built and maintained production landing pages and internal management systems for **local business clients**, replacing manual operational workflows.
- ♦ Internal systems with role-based authentication, operational reporting, and automated PDF generation — still in active use today.
          `,
        skills: ["CSS3", "HTML5", "JavaScript", "SQL"],
      },
    ],
  },
];
