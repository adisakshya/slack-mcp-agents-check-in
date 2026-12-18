import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

export interface Env {
  OAUTH_KV: KVNamespace;
  ASSETS: Fetcher;
  OAUTH_PROVIDER: OAuthHelpers;
  /** Optional override for the public origin (custom domain). Defaults to the request origin. */
  PUBLIC_ORIGIN?: string;
  SLACK_CHANNEL_ID: string;
  /** Secrets (wrangler secret put). Never logged. */
  SLACK_BOT_TOKEN: string;
  AUTH_PASSWORD: string;
  BEARER_TOKEN: string;
}
