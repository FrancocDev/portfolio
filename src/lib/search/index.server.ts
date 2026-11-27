import { getCollection } from "astro:content";
import { HOME_SECTIONS } from "@/lib/constants/home-sections";
import { searchItemId, type SearchItem } from "./core";

const PAGES: Omit<SearchItem, "id" | "kind">[] = [
  { title: "Home", href: "/", description: "Profile, experience and selected work.", keywords: ["start", "profile"] },
  { title: "Articles", href: "/articles", description: "Case studies and essays on production engineering decisions.", keywords: ["blog", "writing", "case studies"] },
  { title: "Projects", href: "/projects", description: "Independent applications, libraries and side projects.", keywords: ["portfolio", "work"] },
  { title: "Labs", href: "/labs", description: "Interactive applied AI experiments you can try.", keywords: ["experiments", "ai", "demos"] },
  { title: "Certifications", href: "/certifications", description: "Courses and certifications.", keywords: ["courses", "credentials"] },
  { title: "Stack", href: "/stack", description: "Technologies and tools he uses.", keywords: ["technologies", "tools", "skills"] },
  { title: "Contact", href: "/contact", description: "Send a message about a project or role.", keywords: ["email", "hire", "message"] },
];

let cached: Promise<SearchItem[]> | null = null;

/** Every searchable item on the site, built from content collections. */
export function getSearchIndex(): Promise<SearchItem[]> {
  cached ??= buildIndex();
  return cached;
}

async function buildIndex(): Promise<SearchItem[]> {
  const [articles, projects, labs, certifications] = await Promise.all([
    getCollection("blog", ({ data }) => !data.draft),
    getCollection("projects"),
    getCollection("labs"),
    getCollection("certifications", ({ data }) => data.display),
  ]);

  const sections: SearchItem[] = HOME_SECTIONS.map(section => ({
    id: searchItemId("section", section.id),
    kind: "section",
    title: section.label,
    description: section.description,
    href: `/#${section.id}`,
    keywords: ["home"],
  }));

  const pages: SearchItem[] = PAGES.map(page => ({
    ...page,
    id: searchItemId("page", page.href === "/" ? "home" : page.href),
    kind: "page",
  }));

  return [
    ...sections,
    ...pages,
    ...articles
      .sort((a, b) => b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime())
      .map(
        (article): SearchItem => ({
          id: searchItemId("article", article.id),
          kind: "article",
          title: article.data.title,
          description: article.data.description,
          href: `/articles/${article.id}`,
          keywords: [...article.data.tags, article.data.category],
        })
      ),
    ...projects
      .sort((a, b) => b.data.score - a.data.score)
      .map(
        (project): SearchItem => ({
          id: searchItemId("project", project.id),
          kind: "project",
          title: project.data.name,
          description: project.data.description,
          href: `/projects/${project.id}`,
          keywords: [...project.data.technologies, ...project.data.tags],
        })
      ),
    ...labs.map(
      (lab): SearchItem => ({
        id: searchItemId("lab", lab.id),
        kind: "lab",
        title: lab.data.name,
        description: lab.data.description,
        href: `/labs/${lab.id}`,
        keywords: [...lab.data.technologies, ...lab.data.tags],
      })
    ),
    ...certifications
      .sort((a, b) => b.data.score - a.data.score)
      .map(
        (certification): SearchItem => ({
          id: searchItemId("certification", certification.id),
          kind: "certification",
          title: certification.data.title,
          description:
            certification.data.description ?? `Issued by ${certification.data.issuer}.`,
          href: certification.data.sourceUrl ?? "/certifications",
          keywords: [certification.data.issuer, ...certification.data.tags],
        })
      ),
  ];
}
