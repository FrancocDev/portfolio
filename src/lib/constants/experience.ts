import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Developer",
        year: "February 2025 - Present",
        description: `
- ♦ Led end-to-end development of a B2B platform, driving a 566.3% MRR increase through full ownership of architecture and infrastructure.
- ♦ Developed scalable features using Next.js, NestJS, and AWS, including complex Stripe Connect and QuickBooks integrations.
- ♦ Collaborated on product roadmaps and UX improvements, aligning technical implementation with user feedback and business goals.
- ♦ Modernized the codebase to enhance performance and system scalability.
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
        year: "August 2024 - February 2025",
        description: `
- ♦ Built a custom multi-domain architecture using Next.js and GCP, allowing independent portals on shared infrastructure.
- ♦ Automated CI/CD pipelines for containerized deployments.
- ♦ Engineered high-concurrency Nest.js services on AWS, implementing auto-scaling and action idempotency.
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
        year: "Feb 2022 – Jul 2024",
        description: `
- ♦ Developed and maintained internal enterprise applications utilizing PHP, HTML5, CSS3, and JavaScript.
- ♦ Engineered durable and reliable business tools that successfully streamlined internal operations and remain in active production today.
- ♦ Collaborated on the full development lifecycle of internal systems, ensuring long-term maintainability and performance.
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
