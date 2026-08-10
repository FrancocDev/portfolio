# LinkedIn Post 1 · MCP/API Server

"**Do you have API docs?**"

That question exposed our real gap: a mature REST API with no developer surface. Every endpoint expected an authenticated dashboard user — no keys, no scopes, no rotation, no rate limits for programmatic traffic.

So before exposing anything, I made it safe:

• **Scope-first keys** (`proposals.list`, `clients.create`) — a read-only key can't send a proposal
• **SHA-256 at rest** + successor-based rotation, no downtime
• **MCP on the same NestJS app** — one tool per operation, over the same application services as REST

The hard part wasn't the transport. It was carrying the authenticated principal through MCP tool calls — solved with `AsyncLocalStorage`.

The moment it clicked: an AI client doing the research (find clients with no recent proposal, pick a template) while a human kept control of the send.

**Lesson:** design internal APIs as if the next consumer isn't your frontend — and might not be a human.

Full deep-dive with the code 👇
https://francoc.dev/articles/01-opening-api-mcp-server

#MCP #NestJS #API #AIAgents
