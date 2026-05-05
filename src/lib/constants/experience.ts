import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Developer",
        year: "02.2025 - Present",
        description: `
- ♦ Inherited an early-stage MVP as the only developer, taking full technical ownership from architecture to deployment. Shipped features that contributed to a 566.3% MRR increase.
- ♦ Developed scalable features using Next.js, NestJS, and AWS, including complex Stripe Connect and QuickBooks integrations.
- ♦ Proposed product changes and UX improvements based on user behavior insights, aligning technical implementation with real user needs.
- ♦ Leveraged AI-assisted development (Claude Code, Cursor) to accelerate feature delivery and prototype product ideas faster.
- ♦ Refactored legacy modules to improve API maintainability and system scalability.
            `,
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
