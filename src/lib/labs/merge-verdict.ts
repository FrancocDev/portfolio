/**
 * Merge Verdict — Jev questions and result mapping (server-only).
 *
 * One System One request answers the three typed judgments the product
 * promises: merge risk, review necessity, and confidence.
 */

import { choice, score, type SystemOneResult } from "@typesafe-ai/sdk";
import { meanConfidence, toAxisScore, toChoiceAxis } from "./answers";
import type { LabVerdictTone, MergeVerdictResult } from "./models";

export const mergeVerdictQuestions = {
  risk: score(
    "Rate the merge risk of the pull request described in the state. Judge only from the diff or description provided; if the input is not a PR diff or description, rate it as critical because the evidence is missing.",
    [
      "Negligible: mechanical change (rename, formatting, generated or comment-only) with no behavior change.",
      "Low: contained change with clear boundaries; easy to reason about and verify.",
      "Moderate: touches logic, shared code, or edge cases; a careful read is warranted.",
      "High: likely to break behavior, data, or an important contract.",
      "Critical: unsafe to merge as-is (security issue, destructive migration, or unrevertable damage).",
    ]
  ),
  review: choice(
    "How much human review does this pull request need before merging?",
    {
      none: "Trivial or generated change; merging without human review is fine.",
      standard: "Normal review: skim the diff, confirm intent, check tests.",
      deep: "Thorough review: trace call paths, tests, and edge cases before merging.",
      block: "Do not merge until specific problems in the change are fixed.",
    }
  ),
};

export type MergeVerdictAnswers =
  SystemOneResult<typeof mergeVerdictQuestions>["answers"];

function deriveVerdict(
  riskScore: number,
  reviewChoice: string
): { label: string; tone: LabVerdictTone } {
  const riskLevel = Math.round(riskScore);

  if (reviewChoice === "block" || riskLevel >= 4) {
    return { label: "Do not merge as-is", tone: "bad" };
  }
  if (riskLevel === 3) {
    return { label: "Hold: high risk, fix first", tone: "bad" };
  }
  if (reviewChoice === "deep" || riskLevel === 2) {
    return { label: "Merge after a careful review", tone: "warn" };
  }
  if (reviewChoice === "standard") {
    return { label: "Merge with a normal review", tone: "warn" };
  }
  return { label: "Low risk: good to merge", tone: "good" };
}

export function buildMergeVerdict(
  answers: MergeVerdictAnswers
): MergeVerdictResult {
  const risk = toAxisScore("risk", "Merge risk", answers.risk, {
    higherIsBetter: false,
  });
  const review = toChoiceAxis("review", "Review needed", answers.review);

  return {
    risk,
    review,
    verdict: { ...deriveVerdict(risk.score, review.choice), derived: true },
    overallConfidence: meanConfidence([risk.confidence, review.confidence]),
  };
}
