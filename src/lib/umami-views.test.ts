import assert from "node:assert/strict";
import test from "node:test";

import { fetchArticleViewCounts, readUmamiConfig } from "./umami-views.ts";

test("reads token-based Umami configuration from server variables", () => {
  assert.deepEqual(
    readUmamiConfig({
      UMAMI_API_URL: "https://analytics.example.com/",
      UMAMI_WEBSITE_ID: "website-id",
      UMAMI_API_TOKEN: "secret-token",
    }),
    {
      baseUrl: "https://analytics.example.com",
      websiteId: "website-id",
      token: "secret-token",
    }
  );
});

test("returns null when Umami credentials are incomplete", () => {
  assert.equal(
    readUmamiConfig({
      UMAMI_WEBSITE_ID: "website-id",
    }),
    null
  );
});

test("fetches pageviews and exposes only article paths", async () => {
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, init });

    return Response.json([
      {
        name: "/articles/quickbooks",
        pageviews: 128,
        visitors: 90,
        visits: 101,
        bounces: 30,
        totaltime: 5000,
      },
      {
        name: "/contact",
        pageviews: 42,
        visitors: 20,
        visits: 25,
        bounces: 4,
        totaltime: 1000,
      },
      {
        name: "/articles/mcp",
        pageviews: 64,
        visitors: 50,
        visits: 55,
        bounces: 10,
        totaltime: 3000,
      },
    ]);
  };

  const views = await fetchArticleViewCounts(
    {
      baseUrl: "https://analytics.example.com",
      websiteId: "website-id",
      token: "secret-token",
    },
    { fetchImpl, now: 2_000 }
  );

  assert.deepEqual(views, {
    "/articles/mcp": 64,
    "/articles/quickbooks": 128,
  });
  assert.equal(requests.length, 1);
  assert.match(
    requests[0].url,
    /\/api\/websites\/website-id\/metrics\/expanded\?/
  );
  assert.match(requests[0].url, /type=path/);
  assert.match(requests[0].url, /endAt=2000/);
  assert.equal(
    new Headers(requests[0].init?.headers).get("authorization"),
    "Bearer secret-token"
  );
});

test("logs into self-hosted Umami when no token is configured", async () => {
  const requests: string[] = [];
  const fetchImpl: typeof fetch = async input => {
    const url = String(input);
    requests.push(url);

    if (url.endsWith("/api/auth/login")) {
      return Response.json({ token: "login-token" });
    }

    return Response.json([]);
  };

  await fetchArticleViewCounts(
    {
      baseUrl: "https://analytics.example.com",
      websiteId: "website-id",
      username: "reader",
      password: "password",
    },
    { fetchImpl }
  );

  assert.equal(requests[0], "https://analytics.example.com/api/auth/login");
  assert.match(
    requests[1],
    /https:\/\/analytics\.example\.com\/api\/websites\/website-id\/metrics\/expanded/
  );
});

test("throws when Umami returns an unsuccessful response", async () => {
  const fetchImpl: typeof fetch = async () =>
    new Response("unauthorized", { status: 401 });

  await assert.rejects(
    fetchArticleViewCounts(
      {
        baseUrl: "https://analytics.example.com",
        websiteId: "website-id",
        token: "bad-token",
      },
      { fetchImpl }
    ),
    /Umami metrics request failed with 401/
  );
});
