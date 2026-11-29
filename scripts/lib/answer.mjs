// Pure logic for reading Adi's answer to an agent question on a Todoist task.
// Agents and Adi post from the same Todoist account, so authorship can't be used.
// Rule: every agent-written comment starts with a bold status header such as
// "**INPUT NEEDED | Claude Code | ...**" or "**IN PROGRESS | Codex | ...**".
// Adi's answer is the first comment after the question that does NOT start with such a header.

export const TIMEOUT_MS = 24 * 60 * 60 * 1000;

const AGENT_HEADER = /^\s*\*\*\s*\[?[A-Z][A-Z \-/]*\]?\s*\|\s*[^|*\n]+\|/;

export const isAgentComment = (content) => AGENT_HEADER.test(content ?? "");
export const isQuestion = (content) => /^\s*\*\*\s*\[?INPUT NEEDED\]?\s*\|/i.test(content ?? "");

const postedAt = (c) => Date.parse(c.posted_at ?? c.postedAt);

/**
 * @param {Array<{id:string, content:string, posted_at?:string, postedAt?:string}>} comments
 * @param {{questionId?: string, now?: number}} opts  questionId defaults to the latest INPUT NEEDED comment.
 * @returns {{status:"answered", question, answer, choice:number|null} | {status:"waiting"|"timed_out", question, ageMs:number} | {status:"no_question"}}
 */
export function findAnswer(comments, { questionId, now = Date.now() } = {}) {
  const sorted = [...comments].sort((a, b) => postedAt(a) - postedAt(b));
  const question = questionId
    ? sorted.find((c) => String(c.id) === String(questionId))
    : [...sorted].reverse().find((c) => isQuestion(c.content));
  if (!question) return { status: "no_question" };
  const after = sorted.filter((c) => postedAt(c) > postedAt(question));
  const answer = after.find((c) => !isAgentComment(c.content));
  if (answer) {
    const m = answer.content.trim().match(/^(\d{1,2})(?:\b|$)/);
    return { status: "answered", question, answer, choice: m ? Number(m[1]) : null };
  }
  const ageMs = now - postedAt(question);
  return { status: ageMs >= TIMEOUT_MS ? "timed_out" : "waiting", question, ageMs };
}
