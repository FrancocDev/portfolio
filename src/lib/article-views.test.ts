import { afterEach, describe, expect, it, vi } from "vitest";

function jsonResponse(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

async function loadModule() {
  vi.resetModules();
  return import("./article-views");
}

describe("getArticleViews", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function stubFetch(handler: (url: string) => Promise<Response>) {
    const fetchMock = vi.fn(async (input: string | URL | Request) =>
      handler(String(input))
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
  }

  it("parses pageviews for /articles/ paths, accepting numeric strings", async () => {
    stubFetch(async url => {
      if (url.includes("/api/share/")) {
        return jsonResponse({ token: "t", websiteId: "w" });
      }
      if (url.includes("/metrics/expanded")) {
        return jsonResponse([
          { name: "/articles/01", pageviews: "12" },
          { name: "/articles/02", pageviews: 7 },
          { name: "/projects", pageviews: 99 },
          { name: "/articles/bad", pageviews: "not-a-number" },
        ]);
      }
      throw new Error(`unexpected fetch: ${url}`);
    });

    const { getArticleViews } = await loadModule();
    const views = await getArticleViews();

    expect(views).toEqual({ "/articles/01": 12, "/articles/02": 7 });
  });

  it("returns an empty object when the share request fails", async () => {
    stubFetch(async url => {
      if (url.includes("/api/share/")) return jsonResponse({}, false);
      throw new Error(`unexpected fetch: ${url}`);
    });

    const { getArticleViews } = await loadModule();
    expect(await getArticleViews()).toEqual({});
  });

  it("falls back to the advertised daterange when now is rejected", async () => {
    let metricsCalls = 0;
    stubFetch(async url => {
      if (url.includes("/api/share/")) {
        return jsonResponse({ token: "t", websiteId: "w" });
      }
      if (url.includes("/metrics/expanded")) {
        metricsCalls += 1;
        return jsonResponse(
          [{ name: "/articles/01", pageviews: 3 }],
          metricsCalls > 1
        );
      }
      if (url.includes("/daterange")) {
        return jsonResponse({ endDate: "2026-01-01T00:00:00Z" });
      }
      throw new Error(`unexpected fetch: ${url}`);
    });

    const { getArticleViews } = await loadModule();

    expect(await getArticleViews()).toEqual({ "/articles/01": 3 });
    expect(metricsCalls).toBe(2);
  });

  it("memoizes one upstream fetch sequence across calls", async () => {
    const fetchMock = stubFetch(async url => {
      if (url.includes("/api/share/")) {
        return jsonResponse({ token: "t", websiteId: "w" });
      }
      if (url.includes("/metrics/expanded")) {
        return jsonResponse([{ name: "/articles/01", pageviews: 1 }]);
      }
      throw new Error(`unexpected fetch: ${url}`);
    });

    const { getArticleViews } = await loadModule();
    await getArticleViews();
    await getArticleViews();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
