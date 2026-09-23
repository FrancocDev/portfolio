/**
 * Shared building blocks for the Labs consoles: request hook, inputs,
 * result rows, receipts, and visible error states.
 */

import { useCallback, useState } from "react";
import { AlertCircle, Loader2, Play } from "lucide-react";
import type {
  AxisScoreResult,
  ChoiceAxisResult,
  LabReceipt,
  LabResponse,
  AxisTone,
} from "@/lib/labs/models";

export type LabPhase = "idle" | "running" | "done" | "error";

export interface LabErrorView {
  code: string;
  message: string;
}

/** POST a JSON body to a lab endpoint and decode the shared envelope. */
export function useLabRequest<TBody, TResult>(path: string) {
  const [phase, setPhase] = useState<LabPhase>("idle");
  const [data, setData] = useState<{
    result: TResult;
    receipt: LabReceipt;
  } | null>(null);
  const [error, setError] = useState<LabErrorView | null>(null);

  const run = useCallback(
    async (body: TBody) => {
      setPhase("running");
      setError(null);

      try {
        const response = await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        const payload = (await response
          .json()
          .catch(() => null)) as LabResponse<TResult> | null;

        if (!payload) {
          setPhase("error");
          setError({
            code: "internal_error",
            message: "The server returned an unreadable response.",
          });
          return;
        }

        if (!payload.ok) {
          setPhase("error");
          setError(payload.error);
          return;
        }

        setData({ result: payload.result, receipt: payload.receipt });
        setPhase("done");
      } catch {
        setPhase("error");
        setError({
          code: "network_error",
          message: "The request failed. Check your connection and try again.",
        });
      }
    },
    [path]
  );

  const reset = useCallback(() => {
    setPhase("idle");
    setData(null);
    setError(null);
  }, []);

  return { phase, data, error, run, reset };
}

const toneText: Record<AxisTone, string> = {
  good: "text-green-600 dark:text-green-400",
  warn: "text-amber-600 dark:text-amber-400",
  bad: "text-red-700 dark:text-red-300",
  neutral: "text-muted-foreground",
};

const toneBar: Record<AxisTone, string> = {
  good: "bg-green-600 dark:bg-green-400",
  warn: "bg-amber-500 dark:bg-amber-400",
  bad: "bg-red-600 dark:bg-red-400",
  neutral: "bg-muted-foreground",
};

export function toneForAxis(axis: AxisScoreResult): AxisTone {
  const quality = axis.higherIsBetter ? axis.percent : 100 - axis.percent;
  if (quality >= 60) return "good";
  if (quality >= 30) return "warn";
  return "bad";
}

export function LabTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxChars,
  rows = 8,
  disabled = false,
  help,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxChars: number;
  rows?: number;
  disabled?: boolean;
  help?: string;
}) {
  const overLimit = value.length > maxChars;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span
          className={`text-xs tabular-nums ${overLimit ? "text-red-700 dark:text-red-300" : "text-muted-foreground"}`}
        >
          {value.length.toLocaleString("en-US")} /{" "}
          {maxChars.toLocaleString("en-US")}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        spellCheck={false}
        disabled={disabled}
        aria-describedby={help ? `${id}-help` : undefined}
        aria-invalid={overLimit || undefined}
        className="resize-y rounded-md border border-border bg-background px-3 py-2 font-mono text-xs leading-5 text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring focus:outline-none disabled:opacity-60 sm:text-sm"
      />
      {help && (
        <p id={`${id}-help`} className="text-xs text-muted-foreground">
          {help}
        </p>
      )}
    </div>
  );
}

export function LabRunButton({
  phase,
  onClick,
  label,
  disabled = false,
}: {
  phase: LabPhase;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || phase === "running"}
      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 sm:w-auto"
    >
      {phase === "running" ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Play className="size-4" aria-hidden="true" />
      )}
      {phase === "running" ? "Evaluating…" : label}
    </button>
  );
}

/** Visible, safe error state. Missing-key gets a dedicated, actionable copy. */
export function LabErrorBanner({ error }: { error: LabErrorView | null }) {
  if (!error) return null;

  const isConfig =
    error.code === "missing_api_key" || error.code === "invalid_api_key";

  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-md border border-dashed p-3 text-sm ${
        isConfig
          ? "border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          : "border-red-600/70 bg-red-50 text-red-800 dark:border-red-400/70 dark:bg-red-950/40 dark:text-red-200"
      }`}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <span className="font-medium">
          {error.code === "missing_api_key"
            ? "Lab not configured on this deployment"
            : error.code === "rate_limited"
              ? "Rate limited"
              : error.code === "storage_unavailable"
                ? "Storage temporarily unavailable"
                : "Could not evaluate"}
        </span>
        <span className="text-sm opacity-90">{error.message}</span>
        <code className="text-xs opacity-70">code: {error.code}</code>
      </div>
    </div>
  );
}

/** Receipts from the provider plus server-measured latency. */
export function LabReceipts({ receipt }: { receipt: LabReceipt }) {
  return (
    <dl
      className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground sm:grid-cols-3"
      aria-label="Evaluation receipts"
    >
      <div>
        <dt className="font-medium text-foreground/80">Model</dt>
        <dd className="font-mono">{receipt.model}</dd>
      </div>
      <div>
        <dt className="font-medium text-foreground/80">Tokens in / out</dt>
        <dd className="font-mono tabular-nums">
          {receipt.usage.inputTokens} / {receipt.usage.outputTokens}
        </dd>
      </div>
      <div>
        <dt className="font-medium text-foreground/80">Latency</dt>
        <dd className="font-mono tabular-nums">
          {receipt.latencyMs} ms{" "}
          <span className="normal-case opacity-80">(server time)</span>
        </dd>
      </div>
    </dl>
  );
}

export function ConfidenceMeter({
  label,
  value,
  derived = false,
}: {
  label: string;
  value: number;
  derived?: boolean;
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {label}
          {derived && " (derived locally)"}
        </span>
        <span className="font-mono text-foreground/80 tabular-nums">
          {percent}%
        </span>
      </div>
      <div
        role="meter"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={`h-full rounded-full ${percent >= 70 ? "bg-green-600 dark:bg-green-400" : percent >= 40 ? "bg-amber-500 dark:bg-amber-400" : "bg-red-600 dark:bg-red-400"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function AxisResultRow({ axis }: { axis: AxisScoreResult }) {
  const tone = toneForAxis(axis);
  const direction = axis.higherIsBetter
    ? "higher is better"
    : "higher is worse";

  return (
    <div className="flex flex-col gap-2 rounded-md border border-dashed border-border p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{axis.label}</span>
        <span className={`text-xs ${toneText[tone]}`}>
          {axis.levelLabel || `level ${axis.level}`}
        </span>
      </div>
      <div
        role="meter"
        aria-valuenow={axis.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${axis.label}: ${axis.levelLabel}`}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={`h-full rounded-full ${toneBar[tone]}`}
          style={{ width: `${axis.percent}%` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          score {axis.score} / {axis.maxScore} · {axis.percent}%
        </span>
        <ConfidenceMeterInline value={axis.confidence} />
        <span>{direction}</span>
      </div>
    </div>
  );
}

function ConfidenceMeterInline({ value }: { value: number }) {
  return (
    <span className="font-mono tabular-nums">
      confidence {(Math.round(value * 1000) / 10).toFixed(1)}%
    </span>
  );
}

export function ChoiceResultRow({
  axis,
  tone = "neutral",
}: {
  axis: ChoiceAxisResult;
  tone?: AxisTone;
}) {
  const probabilities = Object.entries(axis.probabilities).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="flex flex-col gap-2 rounded-md border border-dashed border-border p-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{axis.label}</span>
        <span className={`text-sm font-semibold ${toneText[tone]}`}>
          {axis.choice}
        </span>
      </div>
      <ConfidenceMeter label="Provider confidence" value={axis.confidence} />
      {probabilities.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          {probabilities.map(([option, probability]) => (
            <li
              key={option}
              className={`rounded-sm border px-1.5 py-0.5 font-mono ${option === axis.choice ? "border-border text-foreground" : "border-transparent"}`}
            >
              {option} {(Math.round(probability * 1000) / 10).toFixed(1)}%
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VerdictBanner({
  label,
  tone,
  derived = false,
}: {
  label: string;
  tone: AxisTone;
  derived?: boolean;
}) {
  const style =
    tone === "good"
      ? "border-green-600/50 bg-green-600/10 text-green-700 dark:text-green-400"
      : tone === "warn"
        ? "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-red-600/70 bg-red-50 text-red-800 dark:border-red-400/70 dark:bg-red-950/40 dark:text-red-200";

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 ${style}`}
    >
      <span className="text-sm font-semibold">{label}</span>
      {derived && (
        <span className="text-xs opacity-80">
          derived in code from the answers
        </span>
      )}
    </div>
  );
}
