import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Developer",
        year: "02.2025 - Present",
        description: `
- ♦ Inherited an early-stage B2B MVP as the sole developer, taking full technical ownership from architecture to deployment. The platform had critical stability issues across core user flows; I stabilized the codebase by reviewing existing analytics and user behavior patterns, then established a lightweight process to prioritize fixes based on actual product needs rather than assumptions.
- ♦ Researched competing platforms and analyzed user workflows to identify feature gaps and inefficiencies. Proposed and shipped product improvements — including QuickBooks integrations and billing workflow optimizations — that reduced friction for users and contributed to a 566% MRR increase.
- ♦ Developed scalable features using Next.js, NestJS, and AWS. Built and maintained cloud infrastructure, authentication flows, and third-party service integrations to support a growing user base while ensuring performance and reliability.
- ♦ Refactored legacy modules to improve API maintainability and system scalability. Reduced technical debt, established cleaner architectural patterns, and improved the development workflow to enable faster, safer feature delivery.            `,
        skills: [
          "AWS",
          "NestJS",
          "Next.js",
          "QuickBooks API",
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
        skills: [
          "AWS",
          "CI/CD",
          "GCP",
          "NestJS",
          "Next.js",
        ],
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
        skills: [
          "CSS3",
          "HTML5",
          "JavaScript",
          "PHP",
        ],
      },
    ],
  },
];
