---
name: Merge Verdict
description: Paste a PR diff or a bounded description and get a typed merge-risk, review-need, and confidence verdict.
status: building
category: jev
technologies:
  - Astro
  - TypeScript
  - TypeSafe AI
tags:
  - ai
  - code-review
  - jev
score: 9
date: "2026-09-22"
metrics:
  - label: Judgments per run
    value: "2 typed answers + derived verdict"
  - label: Input limit
    value: "24,000 chars"
---

# Merge Verdict

Merge Verdict answers one question a reviewer asks before every PR: **is this safe to merge, and how hard should I look at it?**

## How it works

You paste a unified diff or a short description of the change. The server sends it to Jev (TypeSafe's System One model) with two typed questions:

- **Merge risk** — a rubric from _negligible_ to _critical_.
- **Review needed** — a choice between `none`, `standard`, `deep`, and `block`.

Both answers come back with probability distributions and provider-reported confidence. The final verdict banner (`Do not merge as-is`, `Merge after a careful review`, `Good to merge`, …) is derived in code from those two answers — it is never generated prose, and it is labeled as derived.

## Limits

- Input: one text field, up to 24,000 characters, validated server-side.
- Rate limit: 10 requests per minute per IP.
- Time budget: 12 seconds total for the provider call, one retry maximum.
- Receipts: model, token usage, and confidence come from the provider; latency is measured server-side. The provider does not report cost, so no cost figure is shown.

## Privacy

The diff is evaluated in the serverless function and never stored. The TypeSafe API key stays on the server (`TYPESAFE_API_KEY`) — it is never sent to the browser, embedded in URLs, or written to logs.
