/** Fixed list of agents allowed to send a check-in. Adding one is a code change on purpose. */
export const AGENTS = {
  "claude-web": { name: "Claude", icon: "claude.png", emoji: ":large_orange_circle:" },
  "claude-duet": { name: "Claude Duet", icon: "claude.png", emoji: ":large_orange_circle:" },
  "claude-code": { name: "Claude Code", icon: "claude-code.png", emoji: ":computer:" },
  chatgpt: { name: "ChatGPT", icon: "chatgpt.png", emoji: ":speech_balloon:" },
  codex: { name: "Codex", icon: "codex.png", emoji: ":robot_face:" },
  gemini: { name: "Gemini", icon: "gemini.png", emoji: ":gem:" },
  perplexity: { name: "Perplexity", icon: "perplexity.png", emoji: ":mag:" },
} as const;

export type AgentId = keyof typeof AGENTS;
export const AGENT_IDS = Object.keys(AGENTS) as [AgentId, ...AgentId[]];
