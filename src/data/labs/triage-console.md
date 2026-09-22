---
name: Triage Console
description: Paste a ticket or email and classify owning team, urgency, and sender frustration with typed answers.
status: building
category: jev
technologies:
  - Astro
  - TypeScript
  - TypeSafe AI
tags:
  - ai
  - support-ops
  - jev
score: 8
date: "2026-09-22"
metrics:
  - label: Decisions per run
    value: "Team · Urgency · Frustration"
  - label: Input limit
    value: "8,000 chars"
---

# Triage Console

Triage Console does the first minute of support work: who owns this message, how urgent is it, and how upset is the sender?

## How it works

Paste a ticket or email. One server-side request asks Jev three questions in parallel:

- **Team** — a choice between `billing`, `technical`, `product`, `sales`, and `other`.
- **Urgency** — a choice from `low` to `critical`.
- **Frustration** — a four-level rubric from _calm and neutral_ to _angry, hostile language_.

Every answer arrives typed, with probabilities and provider confidence, so the result can be routed by code instead of re-parsed from prose.

## Limits

- Input: 8,000 characters, validated server-side.
- Rate limit: 10 requests per minute per IP.
- Time budget: 12 seconds total for the provider call, one retry maximum.

## Privacy

The message is evaluated in the serverless function and never stored. The TypeSafe API key (`TYPESAFE_API_KEY`) stays server-side and never reaches the browser, URLs, or logs.
