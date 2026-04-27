export const prerender = false;

import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  const baseUrl = import.meta.env.RXRESUME_BASE_URL;
  const resumeId = import.meta.env.RXRESUME_RESUME_ID;
  const apiKey = import.meta.env.RXRESUME_API_KEY;

  if (!baseUrl || !resumeId) {
    return new Response(JSON.stringify({ error: "Missing resume configuration" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const endpoint = `${baseUrl}/api/openapi/resumes/${resumeId}/pdf`;

  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }

  const res = await fetch(endpoint, { headers });

  if (!res.ok) {
    return new Response(JSON.stringify({ error: "Failed to generate PDF" }), {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  const data = await res.json();

  return new Response(JSON.stringify({ url: data.url }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
