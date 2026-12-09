import { SELF } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const BASE = "https://example.com";
const MCP_HEADERS = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  "mcp-protocol-version": "2025-06-18",
};

async function rpc(body: unknown, token?: string) {
  const res = await SELF.fetch(`${BASE}/mcp`, {
    method: "POST",
    headers: token ? { ...MCP_HEADERS, authorization: `Bearer ${token}` } : MCP_HEADERS,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const line = text.split("\n").find((l) => l.startsWith("data: "));
  return { status: res.status, headers: res.headers, data: line ? JSON.parse(line.slice(6)) : text ? JSON.parse(text) : undefined };
}

const notifyCall = (args: unknown) => ({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "notify", arguments: args } });
const task = { title: "Pick a DB", url: "https://app.todoist.com/app/task/123" };

let slackCalls: { url: string; init: RequestInit }[];
let slackReply: Record<string, unknown>;

beforeEach(() => {
  slackCalls = [];
  slackReply = { ok: true, ts: "1.2" };
  const realFetch = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith("https://slack.com/")) {
      slackCalls.push({ url, init: init ?? {} });
      return new Response(JSON.stringify(slackReply), { headers: { "content-type": "application/json" } });
    }
    return realFetch(input, init);
  });
});
afterEach(() => vi.restoreAllMocks());

describe("public routes", () => {
  it("serves a landing line and agent logos", async () => {
    expect(await (await SELF.fetch(`${BASE}/`)).text()).toContain("/mcp");
    const icon = await SELF.fetch(`${BASE}/icons/claude-code.png`);
    expect(icon.status).toBe(200);
    expect(icon.headers.get("content-type")).toContain("image/png");
    await icon.arrayBuffer();
  });
  it("publishes OAuth discovery metadata for its own origin", async () => {
    const prm = await (await SELF.fetch(`${BASE}/.well-known/oauth-protected-resource/mcp`)).json<Record<string, unknown>>();
    expect(prm.resource).toBe(`${BASE}/mcp`);
    const as = await (await SELF.fetch(`${BASE}/.well-known/oauth-authorization-server`)).json<Record<string, unknown>>();
    expect(as.authorization_endpoint).toBe(`${BASE}/authorize`);
    expect(as.registration_endpoint).toBe(`${BASE}/oauth/register`);
  });
});

describe("auth", () => {
  it("rejects /mcp without a token, with a discovery challenge", async () => {
    const r = await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    expect(r.status).toBe(401);
    expect(r.headers.get("www-authenticate")).toContain("resource_metadata=");
  });
  it("rejects a wrong bearer token", async () => {
    expect((await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, "nope")).status).toBe(401);
  });
  it("accepts the static bearer token", async () => {
    const r = await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, "test-bearer");
    expect(r.status).toBe(200);
    expect(r.data.result.tools.map((t: { name: string }) => t.name)).toEqual(["notify"]);
  });
});

describe("notify", () => {
  it("posts one Slack message with the agent's official name and logo", async () => {
    const r = await rpc(notifyCall({ agent: "codex", tasks: [task, { ...task, title: "Second" }] }), "test-bearer");
    expect(r.data.result.isError).toBeFalsy();
    expect(r.data.result.content[0].text).toBe("Sent: Codex: 2 tasks need your input");
    expect(slackCalls).toHaveLength(1);
    const body = JSON.parse(String(slackCalls[0].init.body));
    expect(slackCalls[0].url).toBe("https://slack.com/api/chat.postMessage");
    expect(body).toMatchObject({ channel: "C0CMM5TFX0B", username: "Codex", icon_url: `${BASE}/icons/codex.png` });
    expect((slackCalls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer xoxb-test");
  });
  it("reports Slack errors without leaking the token", async () => {
    slackReply = { ok: false, error: "not_in_channel" };
    const r = await rpc(notifyCall({ agent: "claude-code", tasks: [task] }), "test-bearer");
    expect(r.data.result.isError).toBe(true);
    expect(r.data.result.content[0].text).toContain("not_in_channel");
    expect(JSON.stringify(r.data)).not.toContain("xoxb-test");
  });
  it.each([
    ["unknown agent", { agent: "grok", tasks: [task] }],
    ["non-Todoist URL", { agent: "codex", tasks: [{ title: "x", url: "https://evil.example/task" }] }],
    ["no tasks", { agent: "codex", tasks: [] }],
  ])("rejects %s without calling Slack", async (_name, args) => {
    const r = await rpc(notifyCall(args), "test-bearer");
    expect(r.data.result.isError).toBe(true);
    expect(slackCalls).toHaveLength(0);
  });
});
