import type { APIRoute } from "astro";
import { z } from "zod";
import { LABS_LIMITS } from "@/lib/labs/config";
import { createJevRoute } from "@/lib/labs/route";
import { buildTriage, triageQuestions } from "@/lib/labs/triage";
import { runJev } from "@/lib/labs/jev";

export const prerender = false;

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste the ticket or email you want triaged.")
    .max(
      LABS_LIMITS.triageMaxChars,
      `Keep the input under ${LABS_LIMITS.triageMaxChars.toLocaleString("en-US")} characters.`
    ),
});

export const POST: APIRoute = createJevRoute({
  schema,
  evaluate: async ({ text }) => {
    const { result, latencyMs } = await runJev({
      state: { message: text },
      questions: triageQuestions,
    });

    return {
      result: buildTriage(result.answers),
      model: result.model,
      usage: result.usage,
      latencyMs,
    };
  },
});
