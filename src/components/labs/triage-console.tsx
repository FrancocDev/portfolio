import { useState } from "react";
import { LABS_LIMITS } from "@/lib/labs/config";
import type { TriageResult } from "@/lib/labs/models";
import type { AxisTone } from "@/lib/labs/models";
import { LabExamples } from "./lab-examples";
import {
  AxisResultRow,
  ChoiceResultRow,
  LabErrorBanner,
  LabReceipts,
  LabRunButton,
  LabTextarea,
  useLabRequest,
} from "./lab-ui";

const urgencyTone: Record<string, AxisTone> = {
  low: "good",
  normal: "neutral",
  high: "warn",
  critical: "bad",
};

const triageExamples = [
  {
    label: "Duplicate charge",
    context: "A frustrated customer needs a same-day billing fix.",
    value:
      "Subject: Charged twice after upgrading\n\nHi, I upgraded my plan yesterday and now I see two invoices for the same month. This happened last month too. Please reverse the extra charge today and confirm my subscription is still active.",
  },
  {
    label: "Login outage",
    context: "Several teammates cannot sign in after an SSO change.",
    value:
      "Subject: Team locked out after SSO update\n\nSince this morning, six people on our team get redirected back to the login page after authenticating with Okta. Password reset does not help. We can still access the admin account using the backup login, but the rest of the team cannot work.",
  },
];

export function TriageConsole() {
  const [text, setText] = useState("");
  const { phase, data, error, run, reset } = useLabRequest<
    { text: string },
    TriageResult
  >("/api/labs/triage");

  const trimmed = text.trim();
  const tooLong = trimmed.length > LABS_LIMITS.triageMaxChars;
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
        id="triage-input"
        label="Ticket or email"
        value={text}
        onChange={setText}
        maxChars={LABS_LIMITS.triageMaxChars}
        rows={10}
        disabled={phase === "running"}
        placeholder={
          "Subject: Charges doubled after plan upgrade\n\nHi, I upgraded yesterday and now I have two invoices for the same month. This is the second time this happens and I need this fixed today."
        }
        help="Paste a support ticket or email. It is evaluated server-side and never stored."
      />

      <LabExamples
        examples={triageExamples}
        onSelect={loadExample}
        disabled={phase === "running"}
      />

      <div className="flex flex-wrap items-center gap-3">
        <LabRunButton
          phase={phase}
          onClick={handleRun}
          label="Triage it"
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
          <ChoiceResultRow axis={data.result.team} />
          <ChoiceResultRow
            axis={data.result.urgency}
            tone={urgencyTone[data.result.urgency.choice] ?? "neutral"}
          />
          <AxisResultRow axis={data.result.frustration} />
          <LabReceipts receipt={data.receipt} />
        </div>
      )}
    </div>
  );
}
