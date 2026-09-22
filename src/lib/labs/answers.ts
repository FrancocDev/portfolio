/**
 * Pure helpers that turn TypeSafe answers into renderable view models.
 * Type-only imports: safe to share with client components.
 */

import type {
  ChoiceCriteria,
  ChoiceResponse,
  ScoreCriteria,
  ScoreResponse,
} from "@typesafe-ai/sdk";
import type { AxisScoreResult, AxisTone, ChoiceAxisResult } from "./models";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function toAxisScore<T extends ScoreCriteria>(
  key: string,
  label: string,
  answer: ScoreResponse<T>,
  options: { higherIsBetter: boolean }
): AxisScoreResult {
  const legend = Object.fromEntries(
    Object.entries(answer.legend).map(([level, text]) => [level, String(text)])
  ) as Record<string, string>;

  const maxScore = Math.max(
    0,
    ...Object.keys(legend).map(level => Number(level))
  );

  const level = clamp(Math.round(answer.score), 0, maxScore);
  const percent =
    maxScore > 0
      ? clamp(Math.round((answer.score / maxScore) * 100), 0, 100)
      : 0;

  const probabilities = Object.fromEntries(
    Object.entries(answer.probabilities).map(([k, v]) => [k, round(Number(v))])
  ) as Record<string, number>;

  return {
    key,
    label,
    score: round(answer.score),
    maxScore,
    level,
    levelLabel: legend[String(level)] ?? "",
    percent,
    higherIsBetter: options.higherIsBetter,
    confidence: round(clamp(answer.confidence, 0, 1)),
    probabilities,
    legend,
  };
}

export function toChoiceAxis<T extends ChoiceCriteria>(
  key: string,
  label: string,
  answer: ChoiceResponse<T>
): ChoiceAxisResult {
  return {
    key,
    label,
    choice: String(answer.choice),
    confidence: round(clamp(answer.confidence, 0, 1)),
    probabilities: Object.fromEntries(
      Object.entries(answer.probabilities).map(([k, v]) => [k, round(Number(v))])
    ) as Record<string, number>,
  };
}

/** Mean of provider confidences; derived locally, callers must label it. */
export function meanConfidence(values: number[]): number {
  if (values.length === 0) return 0;
  return round(
    values.reduce((sum, value) => sum + clamp(value, 0, 1), 0) / values.length
  );
}

export function toneForHigherIsBetter(
  percent: number,
  higherIsBetter: boolean,
  warnAt = 60,
  badAt = 30
): AxisTone {
  const quality = higherIsBetter ? percent : 100 - percent;
  if (quality >= warnAt) return "good";
  if (quality >= badAt) return "warn";
  return "bad";
}
