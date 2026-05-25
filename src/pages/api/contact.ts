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
  // Debug: log ALL env var keys at the very start
  console.error("[/api/contact] DEBUG START");
  console.error("[/api/contact] process.env keys:", Object.keys(process.env));
  console.error("[/api/contact] WEB3FORMS_ACCESS_KEY from process.env:", process.env.WEB3FORMS_ACCESS_KEY ? "PRESENT" : "MISSING");
  console.error("[/api/contact] WEB3FORMS_ACCESS_KEY from import.meta.env:", import.meta.env.WEB3FORMS_ACCESS_KEY ? "PRESENT" : "MISSING");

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
    // In Vercel + Astro SSR, env vars are in process.env
    const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY;

    console.error("[/api/contact] web3formsKey resolved:", web3formsKey ? "YES (length: " + web3formsKey.length + ")" : "NO");

    if (!web3formsKey) {
      console.error("[/api/contact] KEY MISSING - aborting");
      return new Response(
        JSON.stringify({ error: "Contact form is not configured." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    console.error("[/api/contact] Sending to web3forms...");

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

    console.error("[/api/contact] Web3Forms response status:", res.status);

    if (!res.ok) {
      const errorBody = await res.text().catch(() => "No response body");
      console.error("[/api/contact] Web3Forms error body:", errorBody);
      throw new Error(`Web3Forms submission failed. Status: ${res.status}`);
    }

    // Record submission for rate limiting
    rateLimitMap.set(ip, now);

    console.error("[/api/contact] SUCCESS");
    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[/api/contact] CATCH ERROR:", err);
    return new Response(
      JSON.stringify({ error: "Failed to send message. Please try again later." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
