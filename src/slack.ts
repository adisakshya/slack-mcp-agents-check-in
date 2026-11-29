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

export function buildMessage(input: NotifyInput, origin: string, channel: string) {
  const agent = AGENTS[input.agent];
  const n = input.tasks.length;
  const headline = `${agent.name}: ${n} ${n === 1 ? "task needs" : "tasks need"} your input`;
  const lines = input.tasks.map((t) => `• <${t.url}|${escapeSlack(t.title)}>`);
  const note = input.note ? `\n_${escapeSlack(input.note)}_` : "";
  return {
    channel,
    username: agent.name,
    icon_url: `${origin}/icons/${agent.icon}`,
    text: headline, // used for the push notification preview
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `*${escapeSlack(headline)}*\n${lines.join("\n")}${note}` },
      },
    ],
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
