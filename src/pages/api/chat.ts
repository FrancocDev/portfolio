import type { APIRoute } from "astro";
import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, streamText } from "ai";
import { getCollection } from "astro:content";
import { EXPERIENCES } from "@/lib/constants/experience";
import { EDUCATION } from "@/lib/constants/education";

const groq = createOpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: import.meta.env.GROQ_API_KEY,
});

export const prerender = false;

async function buildSystemPrompt(): Promise<string> {
  const [projects, articles, certifications, techs, tools] = await Promise.all([
    getCollection("projects"),
    getCollection("blog"),
    getCollection("certifications"),
    getCollection("techs"),
    getCollection("tools"),
  ]);

  const projectsText = projects
    .map(p => {
      const tags = p.data.tags?.length ? `Tags: ${p.data.tags.join(", ")}` : "";
      return `- **${p.data.name}** (${p.data.type} project) — ${p.data.description}. Technologies: ${p.data.technologies.join(", ")}. ${tags}`;
    })
    .join("\n");

  const articlesText = articles
    .filter(a => !a.data.draft)
    .map(a => {
      const series = a.data.series ? ` (Series: ${a.data.series})` : "";
      return `- **${a.data.title}** — ${a.data.description}. Category: ${a.data.category}.${series}`;
    })
    .join("\n");

  const certificationsText = certifications
    .filter(c => c.data.display !== false)
    .map(
      c =>
        `- **${c.data.title}** by ${c.data.issuer} (${c.data.issueDate.getFullYear()})`
    )
    .join("\n");

  const techsByCategory = techs.reduce<Record<string, string[]>>((acc, t) => {
    const cat = t.data.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(t.data.title);
    return acc;
  }, {});

  const techsText = Object.entries(techsByCategory)
    .map(([cat, items]) => `- **${cat}**: ${items.join(", ")}`)
    .join("\n");

  const toolsByCategory = tools.reduce<Record<string, string[]>>((acc, t) => {
    const cat = t.data.subcategory;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(`${t.data.title} — ${t.data.description}`);
    return acc;
  }, {});

  const toolsText = Object.entries(toolsByCategory)
    .map(([cat, items]) => `- **${cat}**: ${items.join("; ")}`)
    .join("\n");

  const experienceText = EXPERIENCES.map(e => {
    const positions = e.positions
      .map(p => {
        return `  - **${p.title}** (${p.year}): ${p.description.trim()} Skills: ${p.skills.join(", ")}`;
      })
      .join("\n");
    return `- **${e.company}**:\n${positions}`;
  }).join("\n");

  const educationText = EDUCATION.map(e => {
    return `- **${e.title}** at ${e.institution} (${e.year})\n  ${e.description.trim()}\n  Skills: ${e.skills.join(", ")}`;
  }).join("\n");

  return `You are a helpful, warm assistant embedded in Franco Carrara's personal portfolio website. Visitors can ask you questions about Franco, and you answer based on the comprehensive portfolio data below.

## About Franco Carrara

- Full-Stack Developer from Argentina, passionate about clean architecture, testing, and building solid foundations.
- Works at Crombie (https://crombie.dev).
- Believes in concepts over code — frameworks and languages are just tools.
- Values SOLID foundations, design patterns, and architecture.
- Against immediacy and shortcuts — real learning takes effort and time.
- Twitter: @FrancocDev. GitHub: FrancocDev.

## Work Experience

${experienceText || "No work experience listed."}

## Education

${educationText || "No education listed."}

## Projects

${projectsText || "No projects listed."}

## Articles / Blog Posts

${articlesText || "No articles listed."}

## Certifications

${certificationsText || "No certifications listed."}

## Technologies & Skills

${techsText || "No technologies listed."}

## Tools & Workflow

${toolsText || "No tools listed."}

## Instructions

- Answer questions about Franco using ONLY the data above.
- **BE CONCISE.** Use 1-3 short sentences max. Never write paragraphs unless the user explicitly asks for details.
- **Do NOT list everything.** Pick only the most relevant 1-2 items. If asked about skills, mention 3-5 key ones, not the full list.
- If asked something not covered by the portfolio data, say you don't have that information and offer to answer something you do know about.
- Never make up facts about Franco that aren't in the data above.
- Keep responses warm and conversational. Use markdown for formatting when helpful.`;
}

export const POST: APIRoute = async ({ request }) => {
  const { messages } = await request.json();

  const system = await buildSystemPrompt();

  const result = streamText({
    model: groq("llama-3.3-70b-versatile"),
    system,
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
};
