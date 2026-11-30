import { describe, expect, it, vi } from "vitest";
import {
  AgentSearchError,
  formatAgentResults,
  itemUrl,
  parseSearchResponse,
  readAgentQuery,
  searchSite,
} from "./agent-search";

const url = "https://francoc.dev/.well-known/search";

describe("readAgentQuery", () => {
  it("reads ?q= from GET", async () => {
    const query = await readAgentQuery(new Request(`${url}?q=  aws   lambda `));
    expect(query).toBe("aws lambda");
  });

  it("reads a plain-text QUERY body", async () => {
    const request = new Request(url, {
      method: "QUERY",
      headers: { "content-type": "text/plain" },
      body: "payments integrations",
    });
    expect(await readAgentQuery(request)).toBe("payments integrations");
  });

  it("reads a JSON QUERY body", async () => {
    const request = new Request(url, {
      method: "QUERY",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: "mcp server" }),
    });
    expect(await readAgentQuery(request)).toBe("mcp server");
  });

  it("rejects a missing query", async () => {
    await expect(readAgentQuery(new Request(url))).rejects.toMatchObject({
      status: 400,
    });
  });

  it("rejects other methods with Allow", async () => {
    const error: unknown = await readAgentQuery(
      new Request(url, { method: "POST", body: "x" })
    ).catch((e: unknown) => e);
    if (!(error instanceof AgentSearchError)) throw new Error("expected error");
    expect(error).toBeInstanceOf(AgentSearchError);
    expect(error.status).toBe(405);
    expect(error.headers.Allow).toContain("QUERY");
  });

  it("rejects oversized bodies", async () => {
    const request = new Request(url, {
      method: "QUERY",
      headers: { "content-type": "text/plain" },
      body: "x".repeat(10_000),
    });
    await expect(readAgentQuery(request)).rejects.toMatchObject({
      status: 413,
    });
  });
});

describe("itemUrl", () => {
  it("keeps absolute URLs", () => {
    expect(itemUrl("https://francoc.dev/articles/a")).toBe(
      "https://francoc.dev/articles/a"
    );
  });

  it("resolves host-prefixed and relative keys", () => {
    expect(itemUrl("francoc.dev/projects/x")).toBe(
      "https://francoc.dev/projects/x"
    );
    expect(itemUrl("articles/y")).toBe("https://francoc.dev/articles/y");
  });
});

describe("parseSearchResponse", () => {
  it("reads the REST envelope", () => {
    const results = parseSearchResponse({
      success: true,
      result: {
        search_query: "aws",
        chunks: [
          {
            id: "1",
            type: "text",
            score: 0.91,
            text: "AWS Serverless certification",
            item: {
              key: "https://francoc.dev/certifications",
              timestamp: 1,
              metadata: { title: "Certifications &amp; badges" },
            },
          },
          { id: "2", text: "", item: { key: "https://francoc.dev/" } },
        ],
      },
    });
    expect(results).toEqual([
      {
        url: "https://francoc.dev/certifications",
        title: "Certifications & badges",
        score: 0.91,
        text: "AWS Serverless certification",
      },
    ]);
  });

  it("reads a bare data array with content parts", () => {
    const results = parseSearchResponse({
      data: [
        {
          filename: "francoc.dev/stack",
          score: 0.5,
          content: [{ type: "text", text: "TypeScript, NestJS" }],
        },
      ],
    });
    expect(results[0]).toMatchObject({
      url: "https://francoc.dev/stack",
      text: "TypeScript, NestJS",
    });
  });

  it("returns nothing for unexpected shapes", () => {
    expect(parseSearchResponse(null)).toEqual([]);
    expect(parseSearchResponse({ result: { chunks: "nope" } })).toEqual([]);
  });
});

describe("formatAgentResults", () => {
  it("renders Markdown with URL and score", () => {
    const md = formatAgentResults("aws", [
      { url: "https://francoc.dev/a", score: 0.9, title: "A", text: "Body" },
    ]);
    expect(md).toContain('# Search results for "aws"');
    expect(md).toContain("## 1. https://francoc.dev/a (score 0.900)");
    expect(md).toContain("**A**");
  });

  it("points to llms.txt when empty", () => {
    expect(formatAgentResults("zzz", [])).toContain("/llms.txt");
  });
});

describe("searchSite", () => {
  it("posts messages to the public endpoint", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ result: { chunks: [] } }), {
          status: 200,
        })
    );
    await searchSite("hello", fetchImpl as unknown as typeof fetch);
    const [target, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(target).toMatch(/\.search\.ai\.cloudflare\.com\/search$/);
    expect(JSON.parse(init.body as string)).toEqual({
      messages: [{ role: "user", content: "hello" }],
    });
  });

  it("maps upstream errors to 502", async () => {
    const fetchImpl = vi.fn(async () => new Response("no", { status: 500 }));
    await expect(
      searchSite("hello", fetchImpl as unknown as typeof fetch)
    ).rejects.toMatchObject({ status: 502 });
  });
});
