/**
 * Resolve the externally reachable origin for an ephemeral listener.
 * Vercel's runtime Request URL can be an internal localhost URL, so use its
 * deployment hostname there while retaining the request origin in local dev.
 */
export function getWebhookPublicOrigin(
  requestUrl: string,
  environment: Readonly<Record<string, string | undefined>>
): string {
  const deploymentHostname =
    environment.VERCEL_ENV === "production"
      ? (environment.VERCEL_PROJECT_PRODUCTION_URL ?? environment.VERCEL_URL)
      : (environment.VERCEL_URL ??
        environment.VERCEL_PROJECT_PRODUCTION_URL);

  const hostname = deploymentHostname?.trim();
  if (hostname && /^[a-z\d.-]+$/i.test(hostname)) {
    return `https://${hostname}`;
  }

  return new URL(requestUrl).origin;
}
