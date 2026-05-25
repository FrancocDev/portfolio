import type { APIRoute } from "astro";
import { z } from "zod";

export const prerender = false;

// In-memory rate limiter: IP -> timestamp of last submission
const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_MS = 5 * 60 * 1000; // 5 minutes

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  message: z.string().min(10).max(1000),
});

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    // Parse and validate body
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return new Response(
        JSON.stringify({ error: "Invalid input", details: result.error.flatten() }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const { name, email, message } = result.data;

    // Rate limiting by IP
    const ip = clientAddress ?? "unknown";
    const now = Date.now();
    const lastSubmit = rateLimitMap.get(ip);

    if (lastSubmit && now - lastSubmit < RATE_LIMIT_MS) {
      const remaining = Math.ceil((RATE_LIMIT_MS - (now - lastSubmit)) / 1000);
      return new Response(
        JSON.stringify({ error: `Rate limited. Try again in ${remaining}s.` }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }

    // Forward to web3forms
    // Try process.env first (Vercel server), then import.meta.env (Astro)
    const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY || import.meta.env.WEB3FORMS_ACCESS_KEY;

    if (!web3formsKey) {
      console.error("[/api/contact] WEB3FORMS_ACCESS_KEY is not set. Available env:", Object.keys(process.env).filter(k => k.includes("WEB3") || k.includes("ACCESS")));
      return new Response(
        JSON.stringify({ error: "Contact form is not configured." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_key: web3formsKey,
        name,
        email,
        message,
        subject: `New contact from ${name}`,
      }),
    });

    if (!res.ok) {
      const errorBody = await res.text().catch(() => "No response body");
      console.error(`[/api/contact] Web3Forms error: status=${res.status}, body=${errorBody}`);
      throw new Error(`Web3Forms submission failed. Status: ${res.status}`);
    }

    // Record submission for rate limiting
    rateLimitMap.set(ip, now);

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[/api/contact] Error:", err);
    return new Response(
      JSON.stringify({ error: "Failed to send message. Please try again later." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
