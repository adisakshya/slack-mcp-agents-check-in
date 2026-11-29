import { describe, expect, it, vi } from "vitest";
import { buildMessage, escapeSlack, isTodoistUrl, postToSlack } from "../src/slack";

describe("isTodoistUrl", () => {
  it("accepts https Todoist task links", () => {
    expect(isTodoistUrl("https://app.todoist.com/app/task/6j5x2Jr2Vx8MjHJ2")).toBe(true);
    expect(isTodoistUrl("https://todoist.com/showTask?id=1")).toBe(true);
  });
  it("rejects other hosts, http and junk", () => {
    expect(isTodoistUrl("http://app.todoist.com/app/task/1")).toBe(false);
    expect(isTodoistUrl("https://app.todoist.com.evil.com/x")).toBe(false);
    expect(isTodoistUrl("javascript:alert(1)")).toBe(false);
    expect(isTodoistUrl("not a url")).toBe(false);
  });
});

describe("buildMessage", () => {
  const tasks = [
    { title: "Pick a DB <now>", url: "https://app.todoist.com/app/task/1" },
    { title: "Name & logo", url: "https://app.todoist.com/app/task/2" },
  ];
  it("uses official name, logo URL and pluralised headline", () => {
    const m = buildMessage({ agent: "claude-code", tasks }, "https://x.dev", "C1");
    expect(m.username).toBe("Claude Code");
    expect(m.icon_url).toBe("https://x.dev/icons/claude-code.png");
    expect(m.channel).toBe("C1");
    expect(m.text).toBe("Claude Code: 2 tasks need your input");
    expect(m.blocks[0].text.text).toContain("<https://app.todoist.com/app/task/1|Pick a DB &lt;now&gt;>");
    expect(m.blocks[0].text.text).toContain("Name &amp; logo");
  });
  it("singular headline", () => {
    expect(buildMessage({ agent: "codex", tasks: [tasks[0]] }, "o", "C").text).toBe("Codex: 1 task needs your input");
  });
  it("escapes note", () => {
    expect(buildMessage({ agent: "gemini", tasks, note: "<!channel>" }, "o", "C").blocks[0].text.text).toContain("&lt;!channel&gt;");
  });
});

describe("escapeSlack", () => {
  it("escapes control chars", () => expect(escapeSlack("a<b>&c")).toBe("a&lt;b&gt;&amp;c"));
});

describe("postToSlack", () => {
  it("returns ts on ok", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, ts: "1.2" })));
    expect(await postToSlack({ a: 1 }, "tok", f as unknown as typeof fetch)).toEqual({ ok: true, ts: "1.2" });
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });
  it("surfaces Slack errors without leaking the token", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: false, error: "not_in_channel" })));
    const r = await postToSlack({}, "secret-token", f as unknown as typeof fetch);
    expect(r).toEqual({ ok: false, error: "not_in_channel" });
    expect(JSON.stringify(r)).not.toContain("secret-token");
  });
  it("handles HTTP failure", async () => {
    const f = vi.fn(async () => new Response("", { status: 503 }));
    expect(await postToSlack({}, "t", f as unknown as typeof fetch)).toEqual({ ok: false, error: "http_503" });
  });
});
