---
name: Webhook Replay Lab
description: Spin up a short-lived public listener, inspect deliveries live, validate a Stripe signature, and replay safely.
status: building
category: devtool
technologies:
  - Astro
  - TypeScript
  - Web Crypto
tags:
  - devtools
  - webhooks
  - security
score: 9
date: "2026-09-22"
metrics:
  - label: Listener TTL
    value: "60 minutes"
  - label: Capture limit
    value: "256 KB per delivery"
---

# Webhook Replay Lab

A small, single-purpose tool for the moment between "I set up a webhook" and "did my handler get the payload?" — receive it, look at it, verify it, and send it again somewhere safe.

## What it does

1. **Ephemeral listener** — create an unguessable public URL, copy it, and hand it to a provider. The inbox updates by polling; no page refresh needed.
2. **Live inspection** — see method, path, headers, body, timestamp, and delivery order. Credentials in headers, query parameters, and common JSON/text key-value payloads are redacted before storage.
3. **Signature validation** — enter a Stripe endpoint secret locally and validate `stripe-signature` in the browser with Web Crypto. When the secret, the header, or the canonicalization is unavailable, the result says so instead of claiming validation.
4. **Replay + comparison** — pick a delivery, edit a copy of its payload, confirm the target, and compare status, safe response headers, latency, and body (truncated at 64 KB).

## Safety limits

- **Retention**: deliveries live only until the listener expires (60 minutes) or you delete it. There is no archive.
- **Payloads**: 256 KB captured per delivery, 40 headers max, 50 deliveries retained.
- **SSRF**: replay targets must be public `http://` or `https://` URLs. Loopback, private, link-local, metadata, and internal hostnames are blocked — both as literals and after DNS resolution. The connection is pinned to the vetted DNS address to prevent rebinding. Credentials in the URL are rejected, redirects are not followed, and the request times out after 10 seconds.
- **Rate limits**: 15 listener creations per minute per IP, 120 deliveries per minute per listener, 20 replays per minute per IP.
- **No secrets stored**: the signature secret never leaves the browser tab.

## Notes for deployments

Listener state lives in memory during local development and requires Upstash Redis (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) on Vercel. The API returns a clear unavailable response rather than silently using per-instance memory when shared storage is missing.
