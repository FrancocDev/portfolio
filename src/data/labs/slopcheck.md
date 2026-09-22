---
name: Slopcheck
description: Paste text and get per-axis scores for clarity, filler, and weak claims, each with provider confidence.
status: building
category: jev
technologies:
  - Astro
  - TypeScript
  - TypeSafe AI
tags:
  - ai
  - writing
  - jev
score: 8
date: "2026-09-22"
metrics:
  - label: Axes evaluated
    value: "Clarity · Filler · Weak claims"
  - label: Input limit
    value: "20,000 chars"
---

# Slopcheck

Slopcheck tells you where a piece of writing leaks: what is unclear, what is padding, and what is asserted without evidence.

## How it works

Paste any text — a paragraph, a doc section, a post. One server-side request asks Jev three rubric questions in parallel:

- **Clarity** — from _incomprehensible_ to _crystal clear_ (higher is better).
- **Filler** — from _no filler_ to _almost all filler_ (higher is worse).
- **Weak claims** — from _no weak claims_ to _pure assertion_ (higher is worse).

Each axis returns a score, its rubric level, the full probability distribution, and provider confidence. The roll-up banner is computed in code from the three axes and labeled as derived.

## Scope for this version

Text you paste is evaluated directly. Fetching arbitrary URLs is intentionally out of scope: input stays a single bounded text field (20,000 characters max), rate-limited to 10 requests per minute per IP.

## Privacy

Text is evaluated in the serverless function and never stored. The TypeSafe API key (`TYPESAFE_API_KEY`) lives only on the server; receipts show model, tokens, server-measured latency, and provider confidence — never the key.
