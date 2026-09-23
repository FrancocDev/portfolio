import { useState } from "react";
import { LABS_LIMITS } from "@/lib/labs/config";
import type { MergeVerdictResult } from "@/lib/labs/models";
import { LabExamples } from "./lab-examples";
import {
  AxisResultRow,
  ChoiceResultRow,
  ConfidenceMeter,
  LabErrorBanner,
  LabReceipts,
  LabRunButton,
  LabTextarea,
  VerdictBanner,
  useLabRequest,
} from "./lab-ui";

const reviewTone: Record<string, "good" | "warn" | "bad"> = {
  none: "good",
  standard: "warn",
  deep: "warn",
  block: "bad",
};

const mergeVerdictExamples = [
  {
    label: "Payment retry change",
    context: "Retries failed charges without an idempotency key.",
    value: `diff --git a/src/billing/charge.ts b/src/billing/charge.ts
@@ -42,6 +42,8 @@ export async function charge(order: Order) {
-  return provider.charge(order);
+  return withRetry(() => provider.charge(order));
 }
`,
  },
  {
    label: "Auth middleware refactor",
    context: "Moves token validation after the protected handler runs.",
    value: `diff --git a/src/auth/middleware.ts b/src/auth/middleware.ts
@@ -18,8 +18,8 @@ export async function requireUser(request: Request) {
-  const user = await verifySession(request);
-  if (!user) throw new UnauthorizedError();
-  return user;
+  const response = await next();
+  const user = await verifySession(request);
+  if (!user) return response;
+  return user;
 }
`,
  },
];

export function MergeVerdictConsole() {
  const [text, setText] = useState("");
  const { phase, data, error, run, reset } = useLabRequest<
    { text: string },
    MergeVerdictResult
  >("/api/labs/merge-verdict");

  const trimmed = text.trim();
  const tooLong = trimmed.length > LABS_LIMITS.mergeVerdictMaxChars;
  const canRun = trimmed.length > 0 && !tooLong;

  const handleRun = () => {
    if (!canRun) return;
    void run({ text: trimmed });
  };

  const loadExample = (value: string) => {
    reset();
    setText(value);
  };

  return (
    <div className="flex flex-col gap-4">
      <LabTextarea
        id="merge-verdict-input"
        label="PR diff or description"
        value={text}
        onChange={setText}
        maxChars={LABS_LIMITS.mergeVerdictMaxChars}
        rows={10}
        disabled={phase === "running"}
        placeholder={
          "diff --git a/src/billing/charge.ts b/src/billing/charge.ts\n@@ -42,6 +42,9 @@ export async function charge(order: Order) {\n-  return provider.charge(order);\n+  // retry once on transient failures\n+  return withRetry(() => provider.charge(order));"
        }
        help="Paste a unified diff or a bounded description of the change. Everything is evaluated server-side and never stored."
      />

      <LabExamples
        examples={mergeVerdictExamples}
        onSelect={loadExample}
        disabled={phase === "running"}
      />

      <div className="flex flex-wrap items-center gap-3">
        <LabRunButton
          phase={phase}
          onClick={handleRun}
          label="Evaluate merge risk"
          disabled={!canRun}
        />
        {phase === "done" && (
          <button
            type="button"
            onClick={reset}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Clear results
          </button>
        )}
      </div>

      <LabErrorBanner error={error} />

      {phase === "done" && data && (
        <div className="flex flex-col gap-4" aria-live="polite">
          <VerdictBanner
            label={data.result.verdict.label}
            tone={data.result.verdict.tone}
            derived
          />

          <AxisResultRow axis={data.result.risk} />
          <ChoiceResultRow
            axis={data.result.review}
            tone={reviewTone[data.result.review.choice] ?? "neutral"}
          />

          <ConfidenceMeter
            label="Overall confidence (mean of provider confidences)"
            value={data.result.overallConfidence}
            derived
          />

          <LabReceipts receipt={data.receipt} />
        </div>
      )}
    </div>
  );
}
