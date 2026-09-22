import type { APIRoute } from "astro";
import { z } from "zod";
import { LABS_LIMITS } from "@/lib/labs/config";
import { createJevRoute } from "@/lib/labs/route";
import { buildMergeVerdict, mergeVerdictQuestions } from "@/lib/labs/merge-verdict";
import { runJev } from "@/lib/labs/jev";

export const prerender = false;

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste a PR diff or a bounded description.")
    .max(
      LABS_LIMITS.mergeVerdictMaxChars,
      `Keep the input under ${LABS_LIMITS.mergeVerdictMaxChars.toLocaleString("en-US")} characters.`
    ),
});

export const POST: APIRoute = createJevRoute({
  schema,
  evaluate: async ({ text }) => {
    const { result, latencyMs } = await runJev({
      state: { change: text },
      questions: mergeVerdictQuestions,
    });

    return {
      result: buildMergeVerdict(result.answers),
      model: result.model,
      usage: result.usage,
      latencyMs,
    };
  },
});
