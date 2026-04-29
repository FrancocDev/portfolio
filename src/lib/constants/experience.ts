import type { Experience } from "../types";

export const EXPERIENCES: Experience[] = [
  {
    company: "Crombie",
    positions: [
      {
        title: "Full-Stack Developer",
        year: "02.2025 - Present",
        description: `
- ♦ Lideré el desarrollo end-to-end de una plataforma B2B como único desarrollador, impulsando un aumento del 566.3% en MRR con total ownership de la arquitectura y la infraestructura.
- ♦ Desarrollé funcionalidades escalables con Next.js, NestJS y AWS, incluyendo integraciones complejas con Stripe Connect y QuickBooks.
- ♦ Propuse cambios de producto y mejoras de UX basadas en insights de comportamiento de usuarios, alineando la implementación técnica con las necesidades reales de los usuarios.
- ♦ Aproveché el desarrollo asistido por IA (Claude Code, Cursor) para acelerar la entrega de funcionalidades y prototipar ideas de producto más rápido.
- ♦ Refactoricé módulos legacy para mejorar la mantenibilidad de las APIs y la escalabilidad del sistema.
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
- ♦ Diseñé la arquitectura de un sistema multi-dominio custom con Next.js y GCP, permitiendo portales independientes sobre infraestructura compartida.
- ♦ Automatizé pipelines de CI/CD para deployments containerizados.
- ♦ Tuve a cargo servicios de Nest.js de alta concurrencia en AWS, implementando auto-scaling e idempotencia de acciones.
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
- ♦ Construí landing pages y sistemas de gestión internos (CRUDs) para clientes enterprise, llevando el desarrollo completo desde los requerimientos hasta el deployment.
- ♦ Entregué herramientas de negocio confiables que optimizaron operaciones internas y siguen en producción activa hoy.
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
