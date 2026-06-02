import type { APIRoute } from "astro";
import { createChatRoute } from "@francocdev/ai-chat-widget/server";
import { tool } from "ai";
import { z } from "zod";
import { getCollection } from "astro:content";
import { EXPERIENCES } from "@/lib/constants/experience";
import { EDUCATION } from "@/lib/constants/education";
import { checkRateLimit } from "@/lib/rate-limit";

export const prerender = false;

// Chat rate limit: 10 requests per minute per IP
const CHAT_RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minute
};

async function buildSystemPrompt(): Promise<string> {
  const [projects, certifications, techs, tools] = await Promise.all([
    getCollection("projects"),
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
- Keep responses warm and conversational. Use markdown for formatting when helpful.
- **Contact**: If a visitor asks how to contact Franco, or wants to get in touch, send a message, collaborate, or anything related to contacting, you MUST use the showContactForm tool. Do NOT give an email address directly.
- After the user fills out and submits the contact form, acknowledge their message warmly and tell them you'll get back to them soon.
- **Resume**: If a visitor asks for Franco's resume, CV, or wants to download it, you MUST use the downloadResume tool.`;
}

const showContactForm = tool({
  description:
    "Show an inline contact form when the visitor wants to get in touch with Franco. Use this for any question about contacting, collaborating, or sending a message. Do not give an email address directly.",
  inputSchema: z.object({}),
});

const downloadResume = tool({
  description:
    "Provide a download button for Franco's resume/CV when the visitor asks for it. Use this when someone wants to download, view, or get Franco's resume.",
  inputSchema: z.object({}),
});

const handler = createChatRoute({
  apiKey: import.meta.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
  model: "llama-3.3-70b-versatile",
  systemPrompt: buildSystemPrompt,
  tools: { showContactForm, downloadResume },
});

function getClientIp(request: Request, fallback: string | undefined): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return fallback ?? "unknown";
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);

  const result = await checkRateLimit(ip, "chat", CHAT_RATE_LIMIT);

  if (result.limited) {
    return new Response(
      JSON.stringify({
        error: "Too many messages. Please wait a moment before sending another.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(Math.ceil((result.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  return handler(request);
};
