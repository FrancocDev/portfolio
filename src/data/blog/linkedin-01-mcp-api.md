# LinkedIn Post 1 · MCP/API Server

A partner asked for API docs. We had Swagger, technically. No keys. No scopes. No rate limits.

Saying yes meant building a developer surface we could trust, not just mounting an MCP server.

What we shipped:
• Scope-first API keys (`proposals.list`, `clients.create`). A read-only key can't invoice anyone by accident.
• SHA-256 hashed at rest, with successor-based rotation. No downtime, no leaked secrets.
• MCP on the same NestJS app. Same business logic, different transport, zero duplication.
• 14 tools an AI agent can call: list clients, create proposals, check integrations.

The moment it clicked: a customer opened Cursor and asked for clients who hadn't been billed this month. The agent did the research. The human approved the send.

The hard part wasn't the endpoints. It was designing trust. Scopes, rotation and rate limits took 3x longer than the code.

How do you open a production API to AI agents without losing control of it?

Full deep-dive 👇
https://francoc.dev/articles/01-opening-api-mcp-server

#API #MCP #NestJS #AIAgents #DeveloperExperience
