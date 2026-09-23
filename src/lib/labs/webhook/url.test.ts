import { describe, expect, it } from "vitest";
import { getWebhookPublicOrigin } from "./url";

describe("getWebhookPublicOrigin", () => {
  it("uses the configured production domain instead of an internal request URL", () => {
    expect(
      getWebhookPublicOrigin("http://localhost:3000/api/labs/webhooks", {
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "francoc.dev",
        VERCEL_URL: "deployment-hash.vercel.app",
      })
    ).toBe("https://francoc.dev");
  });

  it("uses the deployment hostname for preview deployments", () => {
    expect(
      getWebhookPublicOrigin("http://localhost:3000/api/labs/webhooks", {
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "francoc.dev",
        VERCEL_URL: "preview-hash.vercel.app",
      })
    ).toBe("https://preview-hash.vercel.app");
  });

  it("keeps the request origin during local development", () => {
    expect(
      getWebhookPublicOrigin("http://localhost:4321/api/labs/webhooks", {})
    ).toBe("http://localhost:4321");
  });

  it("ignores malformed deployment host configuration", () => {
    expect(
      getWebhookPublicOrigin("http://localhost:4321/api/labs/webhooks", {
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "https://attacker.example/path",
      })
    ).toBe("http://localhost:4321");
  });
});
