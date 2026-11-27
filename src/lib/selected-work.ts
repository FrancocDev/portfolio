import type { CollectionEntry } from "astro:content";

interface CaseAnchor {
  id: string;
  title: string;
  onCard?: boolean;
}

interface CasePresentation {
  id: string;
  title: string;
  focus: string;
  outcome: string;
  contactPrompt: string;
  anchors?: readonly CaseAnchor[];
}

const casePresentations: readonly CasePresentation[] = [
  {
    id: "02-integration-engine-quickbooks",
    title: "From payments to reconciled books",
    contactPrompt: "Building an integration that needs to recover when systems disagree?",
    focus: "Integrations · QuickBooks + Stripe",
    outcome:
      "Connected invoices, payments, deposits and fees, with recovery from inconsistent remote state.",
    anchors: [
      { id: "the-end-to-end-flow", title: "The End-to-End Flow", onCard: true },
      {
        id: "what-quickbooks-taught-me-about-integration-boundaries",
        title: "What QuickBooks Taught Me About Integration Boundaries",
      },
      {
        id: "building-the-event-driven-integration-engine",
        title: "Building the Event-Driven Integration Engine",
        onCard: true,
      },
    ],
  },
  {
    id: "01-opening-api-mcp-server",
    title: "One application, REST and AI clients",
    contactPrompt: "Opening your product to partners or AI clients without giving away broad access?",
    focus: "API design · Applied AI",
    outcome:
      "Exposed 14 existing operations through MCP with organization-scoped API keys and shared application services.",
  },
  {
    id: "03-rbac-support-mfa",
    title: "Authorization beyond a valid session",
    contactPrompt: "Working through tenant boundaries, support access or MFA recovery?",
    focus: "Security · Multi-tenant SaaS",
    outcome:
      "Replaced broad member access with explicit roles, time-boxed support access and MFA recovery boundaries.",
  },
];

export function getSelectedWork(articles: CollectionEntry<"blog">[]) {
  return casePresentations.flatMap(presentation => {
    const article = articles.find(
      entry => entry.id === presentation.id && !entry.data.draft,
    );
    return article ? [{ ...presentation, article }] : [];
  });
}
