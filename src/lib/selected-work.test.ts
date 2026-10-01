import { describe, expect, it } from "vitest";
import type { CollectionEntry } from "astro:content";
import { getSelectedWork } from "./selected-work";

function article(id: string, draft = false): CollectionEntry<"blog"> {
  return {
    id,
    collection: "blog",
    data: {
      title: "A case study",
      description: "Production decisions",
      pubDatetime: new Date("2026-07-28"),
      draft,
      type: "case-study",
      category: "engineering",
      tags: [],
    },
  };
}

describe("selected work publication boundary", () => {
  it("never links a curated case that is draft or missing", () => {
    const published = article("02-integration-engine-quickbooks");
    const draft = article("01-opening-api-mcp-server", true);
    const cases = getSelectedWork([draft, published]);
    expect(cases).toHaveLength(1);
    expect(cases[0].article).toBe(published);
  });
});
