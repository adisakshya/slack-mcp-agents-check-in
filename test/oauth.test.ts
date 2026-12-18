import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

const BASE = "https://example.com";
const REDIRECT = "https://client.example/callback";

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function startFlow() {
  const reg = await (
    await SELF.fetch(`${BASE}/oauth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_name: "Test <b>client</b>", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none" }),
    })
  ).json<{ client_id: string }>();
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const q = new URLSearchParams({
    response_type: "code", client_id: reg.client_id, redirect_uri: REDIRECT, scope: "notify", state: "s1",
    code_challenge: challenge, code_challenge_method: "S256", resource: `${BASE}/mcp`,
  });
  const page = await SELF.fetch(`${BASE}/authorize?${q}`);
  const html = await page.text();
  const cookie = page.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const handle = html.match(/name="handle" value="([^"]+)"/)![1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  const submit = (fields: Record<string, string>) =>
    SELF.fetch(`${BASE}/authorize?${q}`, {
      method: "POST",
      redirect: "manual",
      headers: { cookie, "content-type": "application/x-www-form-urlencoded", origin: BASE },
      body: new URLSearchParams({ handle, ...fields }),
    });
  return { reg, verifier, html, submit };
}

describe("OAuth with password-gated consent", () => {
  it("escapes the client-supplied name on the consent page", async () => {
    const { html } = await startFlow();
    expect(html).not.toContain("<b>client</b>");
    expect(html).toContain('type="password"');
  });

  it("refuses a wrong password, then completes with the right one and the token works on /mcp", async () => {
    const { reg, verifier, submit } = await startFlow();
    expect((await submit({ password: "wrong", decision: "approve" })).status).toBe(401);

    const ok = await submit({ password: "test-password", decision: "approve" });
    expect(ok.status).toBe(302);
    const loc = new URL(ok.headers.get("location")!);
    expect(loc.origin + loc.pathname).toBe(REDIRECT);
    expect(loc.searchParams.get("state")).toBe("s1");

    const tok = await (
      await SELF.fetch(`${BASE}/oauth/token`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code", code: loc.searchParams.get("code")!, redirect_uri: REDIRECT,
          client_id: reg.client_id, code_verifier: verifier, resource: `${BASE}/mcp`,
        }),
      })
    ).json<{ access_token: string; scope: string }>();
    expect(tok.scope).toBe("notify");

    const mcp = await SELF.fetch(`${BASE}/mcp`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${tok.access_token}`, "content-type": "application/json",
        accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    expect(mcp.status).toBe(200);
    expect(await mcp.text()).toContain('"notify"');
  });

  it("deny redirects back with access_denied", async () => {
    const { submit } = await startFlow();
    const r = await submit({ decision: "deny" });
    expect(r.status).toBe(302);
    expect(new URL(r.headers.get("location")!).searchParams.get("error")).toBe("access_denied");
  });
});
