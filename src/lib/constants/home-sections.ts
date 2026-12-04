import { SHOW_TESTIMONIALS } from "./testimonials";

/**
 * Anchored sections on the home page, in reading order. Shared by the side
 * index rail and the command palette so both stay in sync with the page.
 */
export interface HomeSection {
  id: string;
  label: string;
  /** Short description used by the command palette and semantic search. */
  description: string;
}

export const HOME_SECTIONS: readonly HomeSection[] = [
  {
    id: "about",
    label: "About",
    description: "Who Franco is and how he works as a full-stack product engineer.",
  },
  {
    id: "experience",
    label: "Experience",
    description: "Roles, companies and responsibilities across his career.",
  },
  ...(SHOW_TESTIMONIALS
    ? [
        {
          id: "recommendations",
          label: "Recommendations",
          description: "What people he has worked with say about him.",
        },
      ]
    : []),
  {
    id: "selected-work",
    label: "Selected work",
    description: "Case studies on B2B SaaS, integrations and applied AI.",
  },
  {
    id: "open-source",
    label: "Open source contributions",
    description: "Recent pull requests to other open-source projects, merged or in review.",
  },
  {
    id: "languages",
    label: "Languages",
    description: "Spoken languages and proficiency levels.",
  },
  {
    id: "stack",
    label: "Stack",
    description: "Featured technologies and tools he works with.",
  },
  {
    id: "education",
    label: "Education",
    description: "Degrees, courses and formal education.",
  },
  {
    id: "contact",
    label: "Contact",
    description: "How to reach Franco to discuss a project or role.",
  },
];
