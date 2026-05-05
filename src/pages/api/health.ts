import type { APIRoute } from "astro";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

const groq = createOpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: import.meta.env.GROQ_API_KEY,
});

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const result = streamText({
      model: groq("llama-3.3-70b-versatile"),
      system: "Respond with exactly the word 'ok' and nothing else.",
      messages: [{ role: "user", content: "ping" }],
    });

    const response = await result.toUIMessageStreamResponse();
    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    let text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      text += new TextDecoder().decode(value);
    }

    return new Response(JSON.stringify({ ok: text.includes("ok") }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }
};
