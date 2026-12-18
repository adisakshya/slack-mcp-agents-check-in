# Connecting each agent

Server URL after deploy: `https://agent-check-in.<your-subdomain>.workers.dev/mcp` (Streamable HTTP).
OAuth discovery: `/.well-known/oauth-protected-resource/mcp` and `/.well-known/oauth-authorization-server`.
Client registration: Dynamic Client Registration (`/oauth/register`) **and** Client ID Metadata Documents are both enabled.

Status legend: ✅ verified by running · 📄 per vendor docs / reports, not yet run · ⚠️ known risk

| Agent | How it connects | Auth | Can poll? | Status |
|---|---|---|---|---|
| Claude Code | `claude mcp add --transport http agent-check-in <URL> --header "Authorization: Bearer $AGENT_CHECKIN_TOKEN"` | Bearer | Yes (30 min) | 📄 server side ✅ locally |
| Codex (CLI / IDE / app) | `codex mcp add agent-check-in --url <URL> --bearer-token-env-var AGENT_CHECKIN_TOKEN` | Bearer | Yes | 📄 Streamable HTTP only — matches. Codex **cloud** reading the same config is unconfirmed |
| Claude (web/app) | Settings → Connectors → Add custom connector → URL → sign in with password | OAuth (DCR) | No | 📄 |
| Claude Duet | Same custom connector on the claude.ai account (Claude Duet uses that account's connectors); `agent: "claude-duet"` | OAuth (DCR) | Only on its scheduled runs | 📄 |
| ChatGPT | Settings → Apps/Connectors → Advanced → Developer mode → Create → URL, auth OAuth | OAuth (DCR/CIMD) | No | ⚠️ some reports: Plus/Pro limited to read-only connectors; `notify` is a write tool |
| Gemini (gemini.google.com) | Connected apps → Custom apps → URL | OAuth | No | ⚠️ reportedly personal accounts with Google AI Pro/Ultra only; Streamable HTTP required (matches) |
| Perplexity | Settings → Connectors → Custom → Add MCP connector → Remote → URL, auth OAuth → sign in | OAuth (auto-discovery) | No | 📄 reportedly Pro/Max/Enterprise; Enterprise needs admin toggle |

## Per-agent setup notes

**Claude Code / Codex (autonomous, poll):**
1. Store the bearer token as env var `AGENT_CHECKIN_TOKEN` in the agent environment (never in the repo).
2. Store a Todoist API token as `TODOIST_API_TOKEN` (Todoist → Settings → Integrations → Developer) if the agent has no Todoist MCP connector.
3. Allow network to the Worker host and `api.todoist.com`. Codex cloud: enable agent internet access for the environment and allowlist those hosts; use environment variables, not Secrets (Secrets are removed before the agent phase).
4. Paste `docs/AGENTS-BLOCK.md` into `CLAUDE.md` / `AGENTS.md` with the right `agent` id.

**Chat agents (Claude, ChatGPT, Gemini, Perplexity):**
1. Add the custom connector with the URL above; the browser opens `/authorize`; enter the password; Allow.
2. Paste `docs/AGENTS-BLOCK.md` into the chat's custom instructions / project instructions.
3. They also need a Todoist connector to post the question comment (Claude has one; check the others).

## Verification per agent (task Agent Check-in 7)
Ask the agent: *"Call notify with agent=<id> and task {title: 'Connection test', url: <any Todoist task URL>}."*
Pass = a message in #agents-check-in under that agent's name and logo.

## Sources
- OpenAI Codex MCP docs: https://developers.openai.com/codex/mcp
- ChatGPT auth for MCP apps: https://developers.openai.com/plugins/build/auth.md · Developer mode: https://developers.openai.com/api/docs/guides/developer-mode.md
- Perplexity custom remote connectors: https://www.perplexity.ai/help-center/en/articles/13915507-adding-custom-remote-connectors
- Gemini custom apps (third-party reports, Google page not checked): https://tempreon.com/guides/add-mcp-server-to-gemini · https://docstash.ai/blog/gemini-custom-mcp-connectors
