export interface UmamiConfig {
  baseUrl: string;
  websiteId: string;
  token?: string;
  username?: string;
  password?: string;
}

interface UmamiMetric {
  name?: unknown;
  pageviews?: unknown;
}

interface FetchOptions {
  fetchImpl?: typeof fetch;
  now?: number;
}

type Environment = Record<string, string | undefined>;

export function readUmamiConfig(env: Environment): UmamiConfig | null {
  const baseUrl = env.UMAMI_API_URL?.replace(/\/+$/, "");
  const websiteId = env.UMAMI_WEBSITE_ID;
  const token = env.UMAMI_API_TOKEN;
  const username = env.UMAMI_USERNAME;
  const password = env.UMAMI_PASSWORD;

  if (!baseUrl || !websiteId) return null;
  if (!token && (!username || !password)) return null;

  return {
    baseUrl,
    websiteId,
    ...(token ? { token } : { username, password }),
  };
}

async function getBearerToken(
  config: UmamiConfig,
  fetchImpl: typeof fetch
): Promise<string> {
  if (config.token) return config.token;

  const response = await fetchImpl(`${config.baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: config.username,
      password: config.password,
    }),
  });

  if (!response.ok) {
    throw new Error(`Umami authentication failed with ${response.status}`);
  }

  const payload: unknown = await response.json();
  const token =
    payload &&
    typeof payload === "object" &&
    "token" in payload &&
    typeof payload.token === "string"
      ? payload.token
      : null;

  if (!token) throw new Error("Umami authentication returned no token");
  return token;
}

export async function fetchArticleViewCounts(
  config: UmamiConfig,
  options: FetchOptions = {}
): Promise<Record<string, number>> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const token = await getBearerToken(config, fetchImpl);
  const query = new URLSearchParams({
    startAt: "0",
    endAt: String(options.now ?? Date.now()),
    type: "path",
    limit: "500",
  });
  const url =
    `${config.baseUrl}/api/websites/${config.websiteId}` +
    `/metrics/expanded?${query}`;

  const response = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Umami metrics request failed with ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error("Umami metrics response was not an array");
  }

  return payload
    .filter(
      (metric): metric is UmamiMetric & { name: string; pageviews: number } =>
        typeof metric === "object" &&
        metric !== null &&
        typeof metric.name === "string" &&
        metric.name.startsWith("/articles/") &&
        typeof metric.pageviews === "number" &&
        Number.isFinite(metric.pageviews) &&
        metric.pageviews >= 0
    )
    .sort((a, b) => a.name.localeCompare(b.name))
    .reduce<Record<string, number>>((views, metric) => {
      views[metric.name] = metric.pageviews;
      return views;
    }, {});
}
