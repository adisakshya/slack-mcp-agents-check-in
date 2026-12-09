import { AGENTS, type AgentId } from "./agents";

export interface TaskLink {
  title: string;
  url: string;
}

export interface NotifyInput {
  agent: AgentId;
  tasks: TaskLink[];
  note?: string;
}

const TODOIST_HOSTS = new Set(["app.todoist.com", "todoist.com", "www.todoist.com"]);

export function isTodoistUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && TODOIST_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

/** Escape the three characters Slack mrkdwn treats as control characters. */
export function escapeSlack(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Slack rejects a section block whose text is over 3,000 characters. */
export const SECTION_LIMIT = 3000;

/**
 * Pack lines into as few section texts as fit under SECTION_LIMIT. Schema limits keep any one line
 * (escaped 200-char title + 500-char URL) far below the limit, so a line is never split.
 */
export function packSections(first: string, lines: string[]): string[] {
  const out: string[] = [];
  let cur = first;
  for (const line of lines) {
    if (cur.length + 1 + line.length > SECTION_LIMIT) {
      out.push(cur);
      cur = line;
    } else {
      cur += `\n${line}`;
    }
  }
  out.push(cur);
  return out;
}

export function buildMessage(input: NotifyInput, origin: string, channel: string) {
  const agent = AGENTS[input.agent];
  const n = input.tasks.length;
  const headline = `${agent.name}: ${n} ${n === 1 ? "task needs" : "tasks need"} your input`;
  const lines = input.tasks.map((t) => `• <${t.url}|${escapeSlack(t.title)}>`);
  if (input.note) lines.push(`_${escapeSlack(input.note)}_`);
  return {
    channel,
    username: agent.name,
    icon_url: `${origin}/icons/${agent.icon}`,
    text: headline, // used for the push notification preview
    blocks: packSections(`*${escapeSlack(headline)}*`, lines).map((text) => ({
      type: "section",
      text: { type: "mrkdwn", text },
    })),
    unfurl_links: false,
    unfurl_media: false,
  };
}

export async function postToSlack(
  payload: Record<string, unknown>,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; ts: string } | { ok: false; error: string }> {
  const res = await fetchImpl("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return { ok: false, error: `http_${res.status}` };
  const body = (await res.json()) as { ok: boolean; ts?: string; error?: string };
  return body.ok ? { ok: true, ts: body.ts ?? "" } : { ok: false, error: body.error ?? "unknown_error" };
}
