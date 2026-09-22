/**
 * Triage Console — Jev questions and result mapping (server-only).
 *
 * Classifies a pasted ticket/email into team, urgency, and frustration with
 * one parallel System One request.
 */

import { choice, score, type SystemOneResult } from "@typesafe-ai/sdk";
import { toAxisScore, toChoiceAxis } from "./answers";
import type { TriageResult } from "./models";

export const triageQuestions = {
  team: choice(
    "Which team should own the ticket or email in `message`?",
    {
      billing:
        "Payments, invoices, subscriptions, refunds, and charges.",
      technical:
        "Bugs, outages, integrations, and product defects.",
      product:
        "Feature requests, UX questions, and product feedback.",
      sales:
        "Pricing, upgrades, new accounts, and sales conversations.",
      other: "None of the above applies.",
    }
  ),
  urgency: choice(
    "How urgent is the ticket or email in `message`?",
    {
      low: "No time pressure; can wait for a normal batch.",
      normal: "Should be handled in the current work cycle.",
      high: "Blocking someone; needs attention today.",
      critical: "Production down, money lost, or data at risk right now.",
    }
  ),
  frustration: score(
    "How frustrated is the sender of the ticket or email in `message`?",
    [
      "Calm and neutral: stating facts.",
      "Annoyed but civil: expresses dissatisfaction politely.",
      "Frustrated: complaining, pushing for a fix.",
      "Angry: hostile tone, ultimatums, or insults.",
    ]
  ),
};

export type TriageAnswers = SystemOneResult<typeof triageQuestions>["answers"];

export function buildTriage(answers: TriageAnswers): TriageResult {
  return {
    team: toChoiceAxis("team", "Team", answers.team),
    urgency: toChoiceAxis("urgency", "Urgency", answers.urgency),
    frustration: toAxisScore("frustration", "Frustration", answers.frustration, {
      higherIsBetter: false,
    }),
  };
}
