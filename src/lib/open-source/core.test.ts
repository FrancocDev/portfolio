import { describe, expect, it } from "vitest";
import { buildContributions, type GithubPullSearchItem } from "./core";

const pr = (
  repo: string,
  n: number,
  mergedAt: string | null,
  title = `PR ${n}`
): GithubPullSearchItem => ({
  repository_url: `https://api.github.com/repos/${repo}`,
  title,
  html_url: `https://github.com/${repo}/pull/${n}`,
  closed_at: mergedAt,
  pull_request: { merged_at: mergedAt },
});

const config = {
  username: "FrancocDev",
  excludeRepos: ["skip/me"],
  notes: { "https://github.com/a/one/pull/2": "Fixed the thing." },
  limit: 3,
};

describe("buildContributions", () => {
  it("groups by repository, keeping the newest PR and a count", () => {
    const result = buildContributions(
      [
        pr("a/one", 1, "2025-01-01T00:00:00Z"),
        pr("a/one", 2, "2025-03-01T00:00:00Z", "Newest"),
        pr("a/one", 3, "2025-02-01T00:00:00Z"),
      ],
      config
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      repo: "a/one",
      title: "Newest",
      count: 3,
      note: "Fixed the thing.",
      url: "https://github.com/a/one/pull/2",
    });
    expect(result[0].allUrl).toContain("author%3AFrancocDev");
  });

  it("lists open PRs as open and drops closed-without-merge ones", () => {
    const result = buildContributions(
      [
        {
          ...pr("o/open", 1, null),
          state: "open",
          created_at: "2026-02-01T00:00:00Z",
        },
        {
          ...pr("o/closed", 1, null),
          state: "closed",
          created_at: "2026-03-01T00:00:00Z",
        },
        { ...pr("o/merged", 1, "2026-01-01T00:00:00Z"), state: "closed" },
      ],
      config
    );
    expect(result.map(item => [item.repo, item.status, item.date])).toEqual([
      ["o/open", "open", "2026-02-01T00:00:00Z"],
      ["o/merged", "merged", "2026-01-01T00:00:00Z"],
    ]);
  });

  it("keeps an open PR visible next to a newer merged one in the same repository", () => {
    const result = buildContributions(
      [
        pr("o/repo", 1, "2026-03-01T00:00:00Z"),
        {
          ...pr("o/repo", 2, null),
          state: "open",
          updated_at: "2026-02-01T00:00:00Z",
        },
      ],
      config
    );
    expect(result.map(item => [item.repo, item.status])).toEqual([
      ["o/repo", "merged"],
      ["o/repo", "open"],
    ]);
  });

  it("drops unmerged, excluded and own repositories", () => {
    const result = buildContributions(
      [
        pr("b/two", 1, null),
        pr("Skip/Me", 1, "2025-01-01T00:00:00Z"),
        pr("francocdev/own", 1, "2025-01-01T00:00:00Z"),
        pr("c/three", 1, "2025-01-01T00:00:00Z"),
      ],
      config
    );
    expect(result.map(item => item.repo)).toEqual(["c/three"]);
  });

  it("orders newest first and applies the limit", () => {
    const result = buildContributions(
      [
        pr("a/1", 1, "2024-01-01T00:00:00Z"),
        pr("a/2", 1, "2026-01-01T00:00:00Z"),
        pr("a/3", 1, "2025-01-01T00:00:00Z"),
        pr("a/4", 1, "2023-01-01T00:00:00Z"),
      ],
      config
    );
    expect(result.map(item => item.repo)).toEqual(["a/2", "a/3", "a/1"]);
  });
});
