import type { APIRoute } from "astro";
import { llmDiscoveryResponse } from "../lib/llm-discovery";

export const prerender = true;
export const GET: APIRoute = () => llmDiscoveryResponse(false);
