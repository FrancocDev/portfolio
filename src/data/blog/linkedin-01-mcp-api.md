# LinkedIn Post 1 — MCP/API Server

A partner asked us for API docs. We had a Swagger page, technically. But no keys, no scopes, no rate limiting.

That kicked off a journey that ended with AI agents consuming our API.

What I built:
• Scope-first API keys (`proposals.list`, `clients.create`): a read-only key can't accidentally invoice someone
• SHA-256 hashed at rest, zero-downtime rotation via successor chaining
• MCP server mounted on the same NestJS app: same business logic, different transport, zero duplication
• 14 tools for AI agents: create proposals, manage clients, check integrations

The moment it clicked: a customer opened Cursor, asked "find clients who haven't been billed this month," and the AI agent did it. No custom integration. No API docs reading.

The hard part wasn't the endpoints. It was designing trust: scopes, rotation, and rate limiting took 3x longer than the code.

Full deep-dive 👇
https://francoc.dev/articles/01-opening-api-mcp-server

#API #MCP #NestJS #AIAgents #DeveloperExperience
