import { useState } from "react";
import { LABS_LIMITS } from "@/lib/labs/config";
import type { SlopcheckResult } from "@/lib/labs/models";
import {
  AxisResultRow,
  LabErrorBanner,
  LabReceipts,
  LabRunButton,
  LabTextarea,
  VerdictBanner,
  useLabRequest,
} from "./lab-ui";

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
