import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

export interface Env {
  OAUTH_KV: KVNamespace;
  ASSETS: Fetcher;
  OAUTH_PROVIDER: OAuthHelpers;
  /** Public origin of the Worker, e.g. https://agent-check-in.<sub>.workers.dev */
  PUBLIC_ORIGIN: string;
  SLACK_CHANNEL_ID: string;
  /** Secrets (wrangler secret put). Never logged. */
  SLACK_BOT_TOKEN: string;
  AUTH_PASSWORD: string;
  BEARER_TOKEN: string;
}
