import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { findAnswer, isAgentComment, TIMEOUT_MS } from "../scripts/lib/answer.mjs";

const t0 = Date.parse("2026-11-29T10:00:00Z");
const at = (mins: number) => new Date(t0 + mins * 60_000).toISOString();
const q = { id: "q1", posted_at: at(0), content: "**INPUT NEEDED | Codex | 2026-11-29 10:00 UTC**\n**Decision:** DB?" };

describe("isAgentComment", () => {
  it.each([
    "**INPUT NEEDED | Codex | 2026-11-29**",
    "**IN PROGRESS | Claude Code | 2026-11-29 23:35 UTC**\n\n**Outcome**",
    "**[STATUS] | Claude | now**",
    "**REVIEW | ChatGPT | x**",
  ])("agent header: %s", (c) => expect(isAgentComment(c)).toBe(true));
  it.each(["2", "Go with option 2", "**2** please", "**Bold** thoughts | maybe | later"])("human: %s", (c) =>
    expect(isAgentComment(c)).toBe(false),
  );
});

describe("findAnswer", () => {
  it("returns the first non-agent comment after the question, with numeric choice", () => {
    const r = findAnswer(
      [
        { id: "old", posted_at: at(-10), content: "earlier human note" },
        q,
        { id: "s", posted_at: at(5), content: "**IN PROGRESS | Codex | x**\nstill working" },
        { id: "a", posted_at: at(30), content: "2 — but keep it cheap" },
        { id: "b", posted_at: at(40), content: "actually 3" },
      ],
      { now: t0 + 3_600_000 },
    );
    expect(r.status).toBe("answered");
    expect(r.answer.id).toBe("a");
    expect(r.choice).toBe(2);
  });
  it("free-text answer has null choice", () => {
    const r = findAnswer([q, { id: "a", posted_at: at(1), content: "Use Postgres" }]);
    expect(r).toMatchObject({ status: "answered", choice: null });
  });
  it("waiting before 24h, timed_out after", () => {
    expect(findAnswer([q], { now: t0 + TIMEOUT_MS - 1 }).status).toBe("waiting");
    expect(findAnswer([q], { now: t0 + TIMEOUT_MS }).status).toBe("timed_out");
  });
  it("defaults to the latest question; explicit id wins", () => {
    const q2 = { ...q, id: "q2", posted_at: at(60) };
    const ans = { id: "a", posted_at: at(30), content: "1" };
    expect(findAnswer([q, ans, q2], { now: t0 }).question.id).toBe("q2");
    expect(findAnswer([q, ans, q2], { questionId: "q1" }).status).toBe("answered");
  });
  it("accepts camelCase postedAt (MCP tool output)", () => {
    const r = findAnswer([{ ...q, posted_at: undefined, postedAt: at(0) }, { id: "a", postedAt: at(1), content: "1" }]);
    expect(r.status).toBe("answered");
  });
  it("no question", () => expect(findAnswer([{ id: "x", posted_at: at(0), content: "hi" }]).status).toBe("no_question"));
});
