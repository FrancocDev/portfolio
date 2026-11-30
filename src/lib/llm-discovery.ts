import { getCollection } from "astro:content";
import { SITE } from "./config";
import { PROFILE_INFO } from "./constants/profile";
import { PROFILE_TEXT } from "./constants/profile-text";
import { EXPERIENCES } from "./constants/experience";
import { SOCIAL_URLS } from "./constants/social";

type Resource = {
  title: string;
  description: string;
  path: string;
  body?: string;
};

const absolute = (path: string) => new URL(path, SITE.url).href;
const inline = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .replace(/[\[\]\\]/g, "\\$&")
    .trim();
const link = (item: Resource) =>
  `- [${inline(item.title)}](${absolute(item.path)}): ${inline(item.description)}`;

async function resources() {
  const [articles, projects, labs] = await Promise.all([
    getCollection("blog", ({ data }) => !data.draft),
    getCollection("projects"),
    getCollection("labs"),
  ]);
  const listedLabs = labs.filter(item => item.data.status !== "building");
  return {
    Articles: articles.map(
      (item): Resource => ({
        title: item.data.title,
        description: item.data.description,
        path: `/articles/${item.id}`,
        // MDX may contain executable imports and JSX; publish its metadata, not source.
        body: item.filePath?.endsWith(".md") ? item.body : undefined,
      })
    ),
    Projects: projects.map(
      (item): Resource => ({
        title: item.data.name,
        description: item.data.description,
        path: `/projects/${item.id}`,
      })
    ),
    Labs: listedLabs.map(
      (item): Resource => ({
        title: item.data.name,
        description: `${item.data.description} Status: ${item.data.status}.`,
        path: `/labs/${item.id}`,
      })
    ),
  };
}

/** Public, source-derived Markdown for both static LLM resource endpoints. */
export async function llmDiscoveryResponse(
  expanded = false
): Promise<Response> {
  const groups = await resources();
  const parts = [
    `# ${PROFILE_TEXT.displayName}`,
    `> ${PROFILE_TEXT.role}. ${SITE.desc}`,
    "This is Franco Carrara's public engineering portfolio. The linked pages are the canonical sources. These files aid discovery; they do not guarantee search ranking or inclusion in an AI answer.",
    `## Portfolio\n\n${[
      {
        title: "Home and experience",
        path: "/",
        description:
          "Profile, professional experience, skills, and contact form.",
      },
      {
        title: "Articles",
        path: "/articles",
        description: "Engineering case studies and technical writing.",
      },
      {
        title: "Projects",
        path: "/projects",
        description: "Selected software and open-source work.",
      },
      {
        title: "Labs",
        path: "/labs",
        description: "Interactive engineering experiments.",
      },
      {
        title: "Site search for agents",
        path: "/.well-known/search?q=",
        description:
          "GET with ?q=<query> (or HTTP QUERY) returns matching passages from this site as Markdown.",
      },
      {
        title: "Expanded portfolio text",
        path: "/llms-full.txt",
        description: "Professional experience and published Markdown articles.",
      },
    ]
      .map(link)
      .join("\n")}`,
    `## Profiles\n\n- [LinkedIn](${SOCIAL_URLS.linkedin})\n- [GitHub](${SOCIAL_URLS.github})`,
  ];
  if (expanded) {
    parts.push(`## About\n\n${PROFILE_INFO.about.trim()}`);
    parts.push("## Professional experience");
    for (const experience of EXPERIENCES) {
      for (const position of experience.positions) {
        parts.push(
          `### ${experience.company} — ${position.title}\n\n${position.year}\n\n${position.description.trim()}\n\nSkills: ${position.skills.join(", ")}.`
        );
      }
    }
  }
  for (const [name, items] of Object.entries(groups)) {
    parts.push(
      `## ${name}\n\n${items
        .sort((a, b) => a.path.localeCompare(b.path))
        .map(link)
        .join("\n")}`
    );
    if (expanded) {
      for (const item of items) {
        if (item.body) {
          parts.push(
            `### ${item.title}\n\nSource: ${absolute(item.path)}\n\n${item.body.trim()}`
          );
        }
      }
    }
  }
  return new Response(`${parts.join("\n\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
