// OAuth smoke test: DCR -> /authorize (password) -> token -> /mcp tools/list.
// Usage: BASE=https://... AUTH_PASSWORD=... node scripts/oauth-smoke.mjs  (defaults target wrangler dev)
import crypto from "node:crypto";
const B = process.env.BASE ?? "http://localhost:8787", redirect = "http://localhost:9999/cb";
const reg = await (await fetch(`${B}/oauth/register`, { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ client_name: "Test", redirect_uris: [redirect], token_endpoint_auth_method: "none" }) })).json();
const verifier = crypto.randomBytes(32).toString("base64url");
const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
const q = new URLSearchParams({ response_type: "code", client_id: reg.client_id, redirect_uri: redirect, scope: "notify",
  state: "s1", code_challenge: challenge, code_challenge_method: "S256", resource: `${B}/mcp` });
const page = await fetch(`${B}/authorize?${q}`);
const cookie = page.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const html = await page.text();
const handle = html.match(/name="handle" value="([^"]+)"/)[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
async function post(pw) {
  return fetch(`${B}/authorize?${q}`, { method: "POST", redirect: "manual", headers: { cookie, "content-type": "application/x-www-form-urlencoded", origin: B },
    body: new URLSearchParams({ handle, password: pw, decision: "approve" }) });
}
const bad = await post("wrong"); console.log("wrong password ->", bad.status);
const ok = await post(process.env.AUTH_PASSWORD ?? "localpass"); const loc = ok.headers.get("location"); console.log("right password ->", ok.status, loc?.split("?")[0]);
const code = new URL(loc).searchParams.get("code");
const tok = await (await fetch(`${B}/oauth/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect, client_id: reg.client_id, code_verifier: verifier, resource: `${B}/mcp` }) })).json();
console.log("token issued:", !!tok.access_token, "scope:", tok.scope);
const r = await fetch(`${B}/mcp`, { method: "POST", headers: { authorization: `Bearer ${tok.access_token}`, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
console.log("mcp with oauth token ->", r.status, (await r.text()).includes('"notify"') ? "notify listed" : "??");
