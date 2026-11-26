import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Engineer",
        year: "02.2025 - Present",
        description: `
- ♦ Took product engineering ownership of a proposal-to-billing SaaS for accounting firms — sole developer with a US-based client, leading discovery, prioritization, architecture, and deployment. Stabilized critical user flows by using analytics and user-behavior evidence to prioritize the work that mattered.
- ♦ Designed an event-driven integration engine powering **Stripe, QuickBooks, Zapier, GoHighLevel, and Karbon** on a shared event bus across billing and operational workflows — processing **$4.5M+ in annual payment volume**.
- ♦ From February 2025 to October 2026, helped grow the product from 6 organizations to more than 100. Core monthly recurring revenue grew to more than 6x its starting level.
- ♦ Built and launched a GoHighLevel CRM integration that established a major new recurring-revenue channel within six months.
- ♦ Opened the platform to external and AI clients through **permission-scoped API keys** and a scoped REST + OpenAPI surface, then mounted an **MCP server exposing existing operations as tools** on the same NestJS service layer, so AI agents can safely query data and execute business actions.
- ♦ Developed and refactored scalable Next.js, NestJS, and AWS capabilities across authentication, cloud infrastructure, APIs, and third-party services, improving maintainability and enabling safer feature delivery.            `,
        skills: [
          "AWS",
          "NestJS",
          "Next.js",
          "MCP",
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
- ♦ Automated CI/CD pipelines for containerized deployments.
- ♦ Owned high-concurrency Nest.js services on AWS, implementing auto-scaling and action idempotency.
            `,
        skills: ["AWS", "CI/CD", "GCP", "NestJS", "Next.js"],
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
- ♦ Built and maintained client-facing landing pages and internal management systems with role-based authentication, operational reporting, and automated PDF generation — replacing manual workflows for **several local business clients**, with production systems still in active use today.
          `,
        skills: ["CSS3", "HTML5", "JavaScript", "PHP"],
      },
    ],
  },
];
