// Bearer smoke test against a running server.
// Usage: BASE=https://... BEARER_TOKEN=... node scripts/smoke.mjs [--send]
// Without --send it only checks auth + tools/list. With --send it posts a real test nudge.
const B = process.env.BASE ?? "http://localhost:8787";
const T = process.env.BEARER_TOKEN ?? "localbearer";
const h = { "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" };
const rpc = async (body, auth = true) => {
  const r = await fetch(`${B}/mcp`, { method: "POST", headers: auth ? { ...h, authorization: `Bearer ${T}` } : h, body: JSON.stringify(body) });
  const text = await r.text();
  return { status: r.status, data: text.split("\n").filter((l) => l.startsWith("data: ")).map((l) => JSON.parse(l.slice(6)))[0] };
};
const unauth = await rpc({ jsonrpc: "2.0", id: 0, method: "tools/list" }, false);
console.log("unauthenticated ->", unauth.status, unauth.status === 401 ? "OK" : "FAIL");
const list = await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" });
console.log("tools/list ->", list.status, list.data?.result?.tools?.map((t) => t.name).join(","));
if (process.argv.includes("--send")) {
  const call = await rpc({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "notify", arguments: {
    agent: process.env.AGENT ?? "claude-code",
    tasks: [{ title: "Agent Check-in smoke test", url: process.env.TASK_URL ?? "https://app.todoist.com/app/project/6MHh3wXHJx9fxwgR" }],
    note: "Smoke test, no action needed." } } });
  console.log("notify ->", JSON.stringify(call.data?.result));
}
