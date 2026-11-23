/**
 * Pull requests to other people's repositories (merged or still open),
 * grouped by repository for the home "Open source contributions" section.
 * Pure functions only (unit tested).
 */

/** Subset of a GitHub search/issues item that we rely on. */
export interface GithubPullSearchItem {
  repository_url: string;
  title: string;
  html_url: string;
  /** "open" | "closed". Older snapshots may omit it. */
  state?: string;
  created_at?: string;
  updated_at?: string;
  closed_at: string | null;
  pull_request?: { merged_at: string | null } | null;
}

export type ContributionStatus = "merged" | "open";

export interface OpenSourceContribution {
  /** "owner/name" */
  repo: string;
  repoUrl: string;
  /** Most recent PR in this repository. */
  title: string;
  url: string;
  status: ContributionStatus;
  /** Merge date for merged PRs, last activity for open ones (ISO). */
  date: string;
  /** Number of PRs with this status in this repository. */
  count: number;
  /** Link to the author's PRs with this status in this repository. */
  allUrl: string;
  note?: string;
}

export interface OpenSourceConfig {
  username: string;
  /** "owner/name" repositories to hide (case-insensitive). */
  excludeRepos: readonly string[];
  /** Optional one-line context keyed by PR URL. */
  notes: Readonly<Record<string, string>>;
  limit: number;
}

export const OPEN_SOURCE_CONFIG: OpenSourceConfig = {
  username: "FrancocDev",
  excludeRepos: ["RumualdoPablo/crombieCodeAcademy", "nsdonato/recursostech"],
  notes: {},
  limit: 5,
};

/** GitHub search query: every PR by the user outside their own repositories. */
export function contributionsQuery(username: string): string {
  return `author:${username} type:pr -user:${username}`;
}

export function githubSearchUrl(username: string): string {
  return `https://github.com/search?${new URLSearchParams({
    q: contributionsQuery(username),
    type: "pullrequests",
  })}`;
}

function repoFromApiUrl(url: string): string | null {
  const match = url.match(/\/repos\/([^/]+\/[^/]+)$/);
  return match ? match[1] : null;
}

/** Merged PRs and still-open PRs count; closed-without-merge ones do not. */
function statusOf(
  item: GithubPullSearchItem
): { status: ContributionStatus; date: string } | null {
  const mergedAt = item.pull_request?.merged_at;
  if (mergedAt) return { status: "merged", date: mergedAt };
  const lastActivity = item.updated_at ?? item.created_at;
  if (item.state === "open" && lastActivity)
    return { status: "open", date: lastActivity };
  return null;
}

/**
 * Keep merged and open PRs, drop excluded and own repositories, group by
 * repository and status (newest PR represents the group) and return the most recent
 * groups first.
 */
export function buildContributions(
  items: readonly GithubPullSearchItem[],
  config: OpenSourceConfig
): OpenSourceContribution[] {
  const excluded = new Set(config.excludeRepos.map(repo => repo.toLowerCase()));
  const own = `${config.username.toLowerCase()}/`;
  const groups = new Map<string, OpenSourceContribution>();

  for (const item of items) {
    const state = statusOf(item);
    const repo = repoFromApiUrl(item.repository_url);
    if (!state || !repo) continue;
    const repoKey = repo.toLowerCase();
    if (excluded.has(repoKey) || repoKey.startsWith(own)) continue;
    // Merged and open PRs group separately, so an open PR is never hidden
    // behind a newer merged one in the same repository.
    const key = `${repoKey}#${state.status}`;

    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      if (state.date <= existing.date) continue;
    }

    const repoUrl = `https://github.com/${repo}`;
    const allQuery = new URLSearchParams({
      q: `is:pr is:${state.status} author:${config.username}`,
    });
    groups.set(key, {
      repo,
      repoUrl,
      title: item.title.trim(),
      url: item.html_url,
      status: state.status,
      date: state.date,
      count: existing?.count ?? 1,
      allUrl: `${repoUrl}/pulls?${allQuery}`,
      note: config.notes[item.html_url],
    });
  }

  return [...groups.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, config.limit);
}
