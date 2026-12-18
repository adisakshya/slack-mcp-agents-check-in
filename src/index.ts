import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { handleAuthorize, safeEqual } from "./auth";
import type { Env } from "./env";
import { mcpHandler } from "./mcp";

const SCOPES = ["notify"];

const originOf = (request: Request, env: Env) => env.PUBLIC_ORIGIN || new URL(request.url).origin;

const apiHandler = {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return mcpHandler(env, originOf(request, env))(request, env, ctx);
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

/** One provider per origin (workers.dev and a custom domain can both serve the Worker). */
const providers = new Map<string, OAuthProvider<Env>>();

export function getProvider(origin: string): OAuthProvider<Env> {
  let provider = providers.get(origin);
  if (provider) return provider;
  const resource = `${origin}/mcp`;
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
    resourceMetadata: { resource, authorization_servers: [origin] },
    // Fallback for headless agents (Claude Code, Codex): a static bearer token stored as a Worker secret.
    resolveExternalToken: async ({ token, env }) =>
      (await safeEqual(token, env.BEARER_TOKEN)) ? { props: { userId: "adi", via: "bearer" }, audience: resource } : null,
  });
  providers.set(origin, provider);
  return provider;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return getProvider(originOf(request, env)).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
