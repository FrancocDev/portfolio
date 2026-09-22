import type { APIRoute } from "astro";
import { z } from "zod";
import { LABS_LIMITS } from "@/lib/labs/config";
import { createJevRoute } from "@/lib/labs/route";
import { buildSlopcheck, slopcheckQuestions } from "@/lib/labs/slopcheck";
import { runJev } from "@/lib/labs/jev";

export const prerender = false;

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste the text you want evaluated.")
    .max(
      LABS_LIMITS.slopcheckMaxChars,
      `Keep the input under ${LABS_LIMITS.slopcheckMaxChars.toLocaleString("en-US")} characters.`
    ),
});

export const POST: APIRoute = createJevRoute({
  schema,
  evaluate: async ({ text }) => {
    const { result, latencyMs } = await runJev({
      state: { draft: text },
      questions: slopcheckQuestions,
    });

    return {
      result: buildSlopcheck(result.answers),
      model: result.model,
      usage: result.usage,
      latencyMs,
    };
  },
});
