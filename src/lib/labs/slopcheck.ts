/**
 * Slopcheck — Jev questions and result mapping (server-only).
 *
 * Three rubric axes (clarity, filler, weak claims) are evaluated in parallel
 * in a single System One request and returned per axis.
 */

import { score, type SystemOneResult } from "@typesafe-ai/sdk";
import { toAxisScore } from "./answers";
import type { LabVerdictTone, SlopcheckResult } from "./models";

export const slopcheckQuestions = {
  clarity: score(
    "How clear is the writing in the state: can a reader follow it on a first pass?",
    [
      "Incomprehensible: meaning cannot be reconstructed.",
      "Hard to follow: dense or disorganized; heavy rework needed.",
      "Understandable with effort: some structure, some ambiguity.",
      "Clear: easy to follow, only minor rough edges.",
      "Crystal clear: precise, well-structured, and easy to scan.",
    ]
  ),
  filler: score(
    "How much of the text in the state is filler (padding, throat-clearing, repetition) rather than information?",
    [
      "No filler: nearly every sentence carries information.",
      "Slight padding: a few redundant phrases.",
      "Moderate filler: noticeable throat-clearing and repetition.",
      "Heavy filler: much of the text restates itself.",
      "Almost all filler: very little concrete content.",
    ]
  ),
  weakClaims: score(
    "How many weak or unsupported claims does the state contain (vague hedges, hype, absolutes, numbers or outcomes with no evidence)?",
    [
      "No weak claims: statements are specific and supported.",
      "One or two soft claims or minor hedging.",
      "Several vague or unsupported claims.",
      "Many weak claims: hype and absolutes without evidence.",
      "Pure assertion: almost nothing checkable.",
    ]
  ),
};

export type SlopcheckAnswers =
  SystemOneResult<typeof slopcheckQuestions>["answers"];

function deriveSummary(
  clarityPercent: number,
  fillerPercent: number,
  weakPercent: number
): { label: string; tone: LabVerdictTone } {
  const quality = (clarityPercent + (100 - fillerPercent) + (100 - weakPercent)) / 3;

  if (quality >= 70) {
    return { label: "Tight writing: ship it", tone: "good" };
  }
  if (quality >= 45) {
    return { label: "Readable, but trim the padding", tone: "warn" };
  }
  return { label: "Heavy on filler and weak claims", tone: "bad" };
}

export function buildSlopcheck(answers: SlopcheckAnswers): SlopcheckResult {
  const clarity = toAxisScore("clarity", "Clarity", answers.clarity, {
    higherIsBetter: true,
  });
  const filler = toAxisScore("filler", "Filler", answers.filler, {
    higherIsBetter: false,
  });
  const weakClaims = toAxisScore(
    "weak_claims",
    "Weak claims",
    answers.weakClaims,
    { higherIsBetter: false }
  );

  return {
    axes: [clarity, filler, weakClaims],
    summary: {
      ...deriveSummary(clarity.percent, filler.percent, weakClaims.percent),
      derived: true,
    },
  };
}
