import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { handleAuthorize, safeEqual } from "./auth";
import type { Env } from "./env";
import { mcpHandler } from "./mcp";

const SCOPES = ["notify"];

const apiHandler = {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return mcpHandler(env, env.PUBLIC_ORIGIN)(request, env, ctx);
  },
};

const defaultHandler: ExportedHandler<Env> = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/authorize") return handleAuthorize(request, env);
    if (pathname.startsWith("/icons/")) return env.ASSETS.fetch(request);
    if (pathname === "/") return new Response("Agent Check-in MCP server. Endpoint: /mcp\n");
    return new Response("Not found", { status: 404 });
  },
};

let provider: OAuthProvider<Env> | undefined;

function getProvider(env: Env): OAuthProvider<Env> {
  if (provider) return provider;
  const resource = `${env.PUBLIC_ORIGIN}/mcp`;
  provider = new OAuthProvider<Env>({
    apiRoute: "/mcp",
    apiHandler,
    defaultHandler,
    authorizeEndpoint: "/authorize",
    tokenEndpoint: "/oauth/token",
    clientRegistrationEndpoint: "/oauth/register",
    scopesSupported: SCOPES,
    requiredScopes: SCOPES,
    clientIdMetadataDocumentEnabled: true,
    resourceMetadata: { resource, authorization_servers: [env.PUBLIC_ORIGIN] },
    // Fallback for headless agents (Claude Code, Codex): a static bearer token stored as a Worker secret.
    resolveExternalToken: async ({ token, env: e }) =>
      (await safeEqual(token, e.BEARER_TOKEN)) ? { props: { userId: "adi", via: "bearer" }, audience: resource } : null,
  });
  return provider;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return getProvider(env).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
