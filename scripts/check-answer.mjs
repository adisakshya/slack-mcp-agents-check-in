#!/usr/bin/env node
// Check whether Adi answered an agent's question on a Todoist task.
// Usage: TODOIST_API_TOKEN=... node scripts/check-answer.mjs <taskId> [questionCommentId]
// Prints one JSON line: {"status":"answered","choice":2,"answer":"..."} | {"status":"waiting",...} | {"status":"timed_out",...}
// Exit codes: 0 answered, 10 waiting, 20 timed out (move task to Blocked), 30 no question found, 1 error.
import { findAnswer } from "./lib/answer.mjs";

const [taskId, questionId] = process.argv.slice(2);
const token = process.env.TODOIST_API_TOKEN;
if (!taskId || !token) {
  console.error("usage: TODOIST_API_TOKEN=... node scripts/check-answer.mjs <taskId> [questionCommentId]");
  process.exit(1);
}

async function listComments(id) {
  const out = [];
  let cursor;
  do {
    const url = new URL("https://api.todoist.com/api/v1/comments");
    url.searchParams.set("task_id", id);
    url.searchParams.set("limit", "200");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Todoist API ${res.status}`);
    const body = await res.json();
    out.push(...(body.results ?? body));
    cursor = body.next_cursor;
  } while (cursor);
  return out;
}

try {
  const r = findAnswer(await listComments(taskId), { questionId });
  const out = { status: r.status };
  if (r.question) out.questionId = r.question.id;
  if (r.status === "answered") Object.assign(out, { choice: r.choice, answer: r.answer.content, answerId: r.answer.id });
  else if (r.ageMs !== undefined) out.hoursWaiting = Math.round((r.ageMs / 36e5) * 10) / 10;
  console.log(JSON.stringify(out));
  process.exit({ answered: 0, waiting: 10, timed_out: 20, no_question: 30 }[r.status]);
} catch (e) {
  console.error(String(e.message ?? e));
  process.exit(1);
}
