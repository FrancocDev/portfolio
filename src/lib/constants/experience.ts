import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Engineer",
        year: "02.2025 - Present",
        description: `
- ♦ Took product engineering ownership of an early-stage B2B SaaS — worked directly with a US-based client as the sole developer, leading discovery, prioritization, architecture, and deployment. Stabilized critical user flows by using analytics and user-behavior evidence to prioritize the work that mattered.
- ♦ Designed and built a reusable integration engine for event-driven workflows, enabling QuickBooks and Zapier integrations across billing and operational workflows.
- ♦ Helped scale core monthly recurring revenue to more than 6x its starting level through product improvements across billing, integrations, and critical user workflows.
- ♦ Built and launched a GoHighLevel CRM integration that established a major new recurring-revenue channel within six months.
- ♦ Opened the platform to partners through permission-scoped API keys and endpoints, documented with OpenAPI; then mounted an MCP server on the same NestJS service layer so AI agents can safely query data and execute business actions.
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
- ♦ Built and maintained client-facing landing pages and internal management systems with role-based authentication, operational reporting, and automated PDF generation. Delivered production systems that replaced manual workflows for enterprise clients and remain in active use today.
          `,
        skills: ["CSS3", "HTML5", "JavaScript", "PHP"],
      },
    ],
  },
];
