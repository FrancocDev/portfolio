/**
 * View models and response envelopes shared by the Labs API routes and the
 * browser consoles. This module is dependency-free on purpose so React
 * components can import it without pulling server-only code into the client
 * bundle.
 */

export type AxisTone = "good" | "warn" | "bad" | "neutral";

/** A rubric-based answer (TypeSafe Score) shaped for rendering. */
export interface AxisScoreResult {
  key: string;
  label: string;
  /** Raw expected score returned by the provider (can fall between levels). */
  score: number;
  /** Highest rubric level available for this axis. */
  maxScore: number;
  /** Rounded level index, clamped to the rubric. */
  level: number;
  /** Rubric description for the rounded level. */
  levelLabel: string;
  /** Normalized 0-100 position along the rubric (provider value, derived scale). */
  percent: number;
  /** Whether a higher score is a better outcome. */
  higherIsBetter: boolean;
  /** Provider-reported confidence for this answer (0-1). */
  confidence: number;
  probabilities: Record<string, number>;
  legend: Record<string, string>;
}

/** A choice answer (TypeSafe Choice) shaped for rendering. */
export interface ChoiceAxisResult {
  key: string;
  label: string;
  choice: string;
  /** Provider-reported confidence for this answer (0-1). */
  confidence: number;
  probabilities: Record<string, number>;
}

/** Receipts shown under every Jev-powered result. */
export interface LabReceipt {
  model: string;
  usage: { inputTokens: number; outputTokens: number };
  /** Wall-clock latency measured in this serverless function. */
  latencyMs: number;
  /** The provider does not report latency; this value is measured server-side. */
  latencySource: "server-measured";
}

export type LabVerdictTone = "good" | "warn" | "bad";

export interface MergeVerdictResult {
  risk: AxisScoreResult;
  review: ChoiceAxisResult;
  /** Deterministic combination of risk + review computed in code, not by the model. */
  verdict: { label: string; tone: LabVerdictTone; derived: true };
  /** Mean of the provider confidences (derived locally, labelled as such). */
  overallConfidence: number;
}

export interface SlopcheckResult {
  axes: AxisScoreResult[];
  /** Deterministic roll-up of the three axes, computed in code. */
  summary: { label: string; tone: LabVerdictTone; derived: true };
}

export interface TriageResult {
  team: ChoiceAxisResult;
  urgency: ChoiceAxisResult;
  frustration: AxisScoreResult;
}

export interface LabSuccess<T> {
  ok: true;
  result: T;
  receipt: LabReceipt;
}

export interface LabFailure {
  ok: false;
  error: { code: string; message: string };
}

export type LabResponse<T> = LabSuccess<T> | LabFailure;

export const LAB_ERROR_MESSAGES: Record<string, string> = {
  missing_api_key:
    "This lab needs a server-side TypeSafe API key. Set TYPESAFE_API_KEY in the environment (locally in .env, and in Vercel project settings) and try again.",
  invalid_api_key:
    "The configured TYPESAFE_API_KEY was rejected by the provider. Check the value configured on the server.",
  invalid_input: "The submitted text could not be validated. Check the input limits and try again.",
  rate_limited: "Too many requests from your IP. Wait a moment and try again.",
  provider_busy: "The TypeSafe API is rate-limiting or overloaded right now. Try again shortly.",
  provider_unavailable: "The TypeSafe API could not be reached. Try again in a moment.",
  provider_timeout: "The TypeSafe API did not answer within the time budget. Try again.",
  payload_too_large: "The payload exceeds the size limit for this endpoint.",
};
