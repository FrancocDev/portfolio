import { describe, expect, it, vi } from "vitest";

vi.mock("astro:content", () => ({
  getCollection: async (name: string, filter?: (entry: unknown) => boolean) => {
    const entries = {
      blog: [
        {
          id: "published",
          filePath: "src/data/blog/published.md",
          body: "## Decision\n\nA public result. [Contact](/#contact)",
          data: {
            title: "Public case",
            description: "Engineering decisions",
            draft: false,
          },
        },
        {
          id: "draft",
          filePath: "src/data/blog/draft.md",
          body: "PRIVATE_DRAFT",
          data: { title: "PRIVATE_DRAFT", description: "Private", draft: true },
        },
        {
          id: "mdx",
          filePath: "src/data/blog/mdx.mdx",
          body: 'import Secret from "./secret";\n<Secret />',
          data: {
            title: "MDX case",
            description: "Public summary",
            draft: false,
          },
        },
      ],
      projects: [
        {
          id: "widget",
          data: { name: "Widget", description: "Public library" },
        },
      ],
      labs: [
        {
          id: "experiment",
          data: {
            name: "Experiment",
            description: "Interactive lab",
            status: "shipped",
          },
        },
      ],
    };
    const collection = entries[name as keyof typeof entries];
    return filter ? collection.filter(filter) : collection;
  },
}));

import { GET as index } from "../pages/llms.txt";
import { GET as alias } from "../pages/llm.txt";
import { GET as full } from "../pages/llms-full.txt";

// Invoke the actual HTTP handlers; only Astro's content-store boundary is replaced.
const context = {} as Parameters<typeof index>[0];

describe("LLM discovery endpoints", () => {
  it("serves a concise canonical index and identical compatibility resource", async () => {
    const response = await index(context);
    const text = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8"
    );
    expect(text).toContain("# Franco Carrara");
    expect(text).toContain("https://francoc.dev/articles/published");
    expect(text).toContain("https://francoc.dev/projects/widget");
    expect(text).toContain("https://francoc.dev/labs/experiment");
    expect(text).not.toContain("A public result.");
    expect(text).not.toContain("PRIVATE_DRAFT");
    expect(await (await alias(context)).text()).toBe(text);
  });

  it("expands public Markdown and experience without drafts or executable MDX", async () => {
    const response = await full(context);
    const text = await response.text();
    expect(response.headers.get("content-type")).toBe(
      "text/plain; charset=utf-8"
    );
    expect(text).toContain("## Professional experience");
    expect(text).toContain("Crombie");
    expect(text).toContain("sole technical ownership");
    expect(text).toContain("A public result.");
    expect(text).toContain("[Contact](/#contact)");
    expect(text).toContain("https://francoc.dev/articles/mdx");
    expect(text).not.toContain("PRIVATE_DRAFT");
    expect(text).not.toContain("import Secret");
    expect(text).not.toContain("<Secret");
  });
});
