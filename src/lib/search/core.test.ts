import { describe, expect, it } from "vitest";
import {
  buildSemanticCriteria,
  isSemanticQuery,
  rankSemanticMatches,
  scoreSearchItem,
  searchItemId,
  searchLocally,
  SEMANTIC_NONE_LABEL,
  type SearchItem,
} from "./core";

const item = (
  kind: SearchItem["kind"],
  title: string,
  description = "",
  keywords: string[] = []
): SearchItem => ({
  id: searchItemId(kind, title),
  kind,
  title,
  description,
  href: `/${kind}/${title}`,
  keywords,
});

const items = [
  item("project", "Finance Tracker", "Personal finance app", ["Next.js", "AI"]),
  item("article", "Integration engine for QuickBooks", "Syncing invoices", ["integrations"]),
  item("section", "Experience", "Roles and companies"),
  item("page", "Projects", "Independent applications"),
  item("lab", "Triage console", "Route support tickets with AI", ["ai"]),
];

describe("searchItemId", () => {
  it("builds a label-safe id", () => {
    expect(searchItemId("article", "01-Opening API / MCP server")).toBe(
      "article_01-opening-api-mcp-server"
    );
  });
});

describe("scoreSearchItem", () => {
  it("requires every token to match and ignores accents and case", () => {
    expect(scoreSearchItem(items[0], "FINANCE app")).toBeGreaterThan(0);
    expect(scoreSearchItem(items[0], "finance kubernetes")).toBe(0);
    expect(scoreSearchItem(items[2], "expérience")).toBeGreaterThan(0);
  });

  it("weighs title above keywords above description", () => {
    const title = scoreSearchItem(item("project", "Stripe"), "stripe");
    const keyword = scoreSearchItem(item("project", "X", "", ["stripe"]), "stripe");
    const description = scoreSearchItem(item("project", "X", "stripe"), "stripe");
    expect(title).toBeGreaterThan(keyword);
    expect(keyword).toBeGreaterThan(description);
  });
});

describe("searchLocally", () => {
  it("always ranks sections and pages before content", () => {
    const results = searchLocally(items, "").map(result => result.kind);
    expect(results).toEqual(["section", "page", "article", "project", "lab"]);
  });

  it("falls back to any meaningful word for natural-language queries", () => {
    expect(
      searchLocally(items, "did you build quickbooks integrations").map(
        result => result.title
      )
    ).toEqual(["Integration engine for QuickBooks"]);
    expect(searchLocally(items, "zz yy")).toEqual([]);
  });

  it("returns only matches", () => {
    expect(searchLocally(items, "ai").map(result => result.title)).toEqual([
      "Finance Tracker",
      "Triage console",
    ]);
  });
});

describe("isSemanticQuery", () => {
  it("only triggers for natural-language queries", () => {
    expect(isSemanticQuery("react")).toBe(false);
    expect(isSemanticQuery("ai app")).toBe(false);
    expect(isSemanticQuery("did you build payments")).toBe(true);
  });
});

describe("semantic ranking", () => {
  it("adds a none label to the criteria", () => {
    const criteria = buildSemanticCriteria(items);
    expect(Object.keys(criteria)).toHaveLength(items.length + 1);
    expect(criteria[SEMANTIC_NONE_LABEL]).toBeDefined();
    expect(criteria[items[0].id]).toContain("Finance Tracker");
  });

  it("drops weak and unknown labels, then puts sections first", () => {
    const matches = rankSemanticMatches(
      {
        [items[0].id]: 0.5,
        [items[2].id]: 0.2,
        [items[1].id]: 0.05,
        unknown_label: 0.9,
        [SEMANTIC_NONE_LABEL]: 0.1,
      },
      items
    );
    expect(matches.map(match => match.id)).toEqual([items[2].id, items[0].id]);
  });

  it("returns nothing when no match beats the none label", () => {
    const matches = rankSemanticMatches(
      { [items[0].id]: 0.15, [SEMANTIC_NONE_LABEL]: 0.8 },
      items
    );
    expect(matches).toEqual([]);
  });
});
