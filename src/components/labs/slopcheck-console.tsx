import { useState } from "react";
import { LABS_LIMITS } from "@/lib/labs/config";
import type { SlopcheckResult } from "@/lib/labs/models";
import { LabExamples } from "./lab-examples";
import {
  AxisResultRow,
  LabErrorBanner,
  LabReceipts,
  LabRunButton,
  LabTextarea,
  VerdictBanner,
  useLabRequest,
} from "./lab-ui";

const slopcheckExamples = [
  {
    label: "Overwritten product update",
    context: "A release note padded with vague, repetitive claims.",
    value:
      "We are incredibly excited to announce a powerful new dashboard experience that helps teams unlock deeper insights. This innovative update is designed to streamline workflows and empower users to make better decisions, faster. By bringing everything together in one place, the dashboard provides a seamless way to stay on top of what matters most.",
  },
  {
    label: "Clear incident update",
    context: "A concise status note with concrete details.",
    value:
      "The export queue stalled at 09:20 UTC after a database connection limit was reached. We raised the limit and restarted 14 delayed jobs. New exports are processing normally; we are checking the affected accounts before closing the incident.",
  },
];

export function SlopcheckConsole() {
  const [text, setText] = useState("");
  const { phase, data, error, run, reset } = useLabRequest<
    { text: string },
    SlopcheckResult
  >("/api/labs/slopcheck");

  const trimmed = text.trim();
  const tooLong = trimmed.length > LABS_LIMITS.slopcheckMaxChars;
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
        id="slopcheck-input"
        label="Text to check"
        value={text}
        onChange={setText}
        maxChars={LABS_LIMITS.slopcheckMaxChars}
        rows={10}
        disabled={phase === "running"}
        placeholder="Paste a paragraph, doc section, or post you want to tighten…"
        help="Paste the text directly — this first version does not fetch URLs. Input is evaluated server-side and never stored."
      />

      <LabExamples
        examples={slopcheckExamples}
        onSelect={loadExample}
        disabled={phase === "running"}
      />

      <div className="flex flex-wrap items-center gap-3">
        <LabRunButton
          phase={phase}
          onClick={handleRun}
          label="Check for slop"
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
            label={data.result.summary.label}
            tone={data.result.summary.tone}
            derived
          />

          <div className="flex flex-col gap-3">
            {data.result.axes.map(axis => (
              <AxisResultRow key={axis.key} axis={axis} />
            ))}
          </div>

          <LabReceipts receipt={data.receipt} />
        </div>
      )}
    </div>
  );
}
