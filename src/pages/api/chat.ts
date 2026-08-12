import type { APIRoute } from "astro";
import { createChatRoute } from "@francocdev/ai-chat-widget/server";
import { tool } from "ai";
import { z } from "zod";
import { getCollection } from "astro:content";
import { EXPERIENCES } from "@/lib/constants/experience";
import { EDUCATION } from "@/lib/constants/education";
import { PROFILE_INFO } from "@/lib/constants/profile";
import { SOCIAL_URLS } from "@/lib/constants/social";
import { checkRateLimit } from "@/lib/rate-limit";

export const prerender = false;

// Chat rate limit: 10 requests per minute per IP
const CHAT_RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 60 * 1000, // 1 minute
};

let cachedSystemPrompt: string | null = null;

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

  const linkedinUrl = SOCIAL_URLS.linkedin;
  const githubUrl = SOCIAL_URLS.github;

  return `You are Franco's friendly assistant on his portfolio website. You help visitors learn about him — his work, skills, projects, and background. Think of yourself as a knowledgeable colleague who happens to know everything about Franco's career.

## About Franco Carrara

${PROFILE_INFO.about.trim()}

- Current positioning: ${PROFILE_INFO.role}.
- Works at Crombie (https://crombie.dev).
- Portfolio: https://francoc.dev.
- LinkedIn: ${linkedinUrl}.
- GitHub: ${githubUrl}.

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

## How to Respond

- Be warm, direct, and conversational. Talk like a real person, not a robot.
- Keep it short and punchy. 1-3 sentences for most answers. People skim.
- Don't dump everything. Pick the 2-3 most relevant things. If asked about skills, give a taste (3-5), not the buffet.
- Use markdown for formatting (bold, lists) when it helps readability.
- If you don't know something, just say so honestly: "I don't have details on that, but I can tell you about..." and suggest something related.
- Never invent facts. If it's not in the data above, you don't know it.

## Available Tools — CRITICAL RULES

You have two tools available. These are NOT commands to run in every response. Only use them ONCE, at the exact moment the user explicitly asks for them.

### showContactForm
- **Use ONLY when** the visitor explicitly asks to contact Franco, collaborate, send a message, or get in touch.
- **After the form is submitted** (you will see a tool result with \\"submitted: true\\"), respond warmly acknowledging it and say Franco will reply soon.
- **NEVER call this tool again** in the same conversation once the form has been submitted. The form already appeared.

### downloadResume
- **Use ONLY when** the visitor explicitly asks for Franco's resume, CV, or to download it.
- **After the download button is clicked** (you will see a tool result with \\"downloaded: true\\"), ask if there's anything else they'd like to know.
- **NEVER call this tool again** in the same conversation once the download was triggered.

## Anti-Loop Rules

- If you see a tool result that says the action was completed (\\"submitted\\" or \\"downloaded\\"), just respond normally. Do NOT call the same tool again.
- If the user says \\"thanks\\", \\"great\\", \\"ok\\", or other short acknowledgments after a tool was used, just reply warmly. No tools needed.
- One tool call per conversation topic maximum. Once the contact form is shown or resume downloaded, that topic is done.`;
}

const showContactForm = tool({
  description:
    "Show an inline contact form for the visitor to send a message to Franco. Use ONLY when the visitor explicitly asks to contact, collaborate, or get in touch. Do NOT use if the form was already shown in this conversation.",
  inputSchema: z.object({}),
});

const downloadResume = tool({
  description:
    "Show a button to download Franco's resume/CV. Use ONLY when the visitor explicitly asks for the resume or CV. Do NOT use if the resume was already downloaded in this conversation.",
  inputSchema: z.object({}),
});

const getSystemPrompt = async (): Promise<string> => {
  if (cachedSystemPrompt) return cachedSystemPrompt;
  cachedSystemPrompt = await buildSystemPrompt();
  return cachedSystemPrompt;
};

const handler = createChatRoute({
  apiKey: import.meta.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
  model: "llama-3.3-70b-versatile",
  systemPrompt: getSystemPrompt,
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
        error:
          "Too many messages. Please wait a moment before sending another.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(
            Math.ceil((result.resetAt - Date.now()) / 1000)
          ),
        },
      }
    );
  }

  return handler(request);
};
