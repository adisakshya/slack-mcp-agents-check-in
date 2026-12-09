# Agent Check-in

One place where Adi's AI agents (Claude, Claude Duet, Claude Code, ChatGPT, Codex, Gemini, Perplexity) say they need his input.
The **question and answer live on the Todoist task**; Slack is only the nudge, sent from each agent's own name and logo.

```
agent ──1. question comment──▶ Todoist task ◀──4. answer comment── Adi
  │                                                               ▲
  └──2. notify (MCP)──▶ this Worker ──3. chat.postMessage──▶ #agents-check-in
  ▲
  └──5. poll every 30 min (Claude Code, Codex) · 24 h no answer → Blocked / Needs My Input
```

## What's here

| Path | Purpose |
|---|---|
| `src/index.ts` | Worker entry: OAuth provider (`/authorize`, `/oauth/*`), MCP endpoint `/mcp`, logo assets `/icons/*` |
| `src/mcp.ts` | MCP server with one tool, `notify` |
| `src/slack.ts` | Message building, Todoist URL validation, Slack call |
| `src/agents.ts` | Fixed agent list → official name + logo |
| `src/auth.ts` | Password-gated consent page, constant-time compare |
| `public/icons/` | Official logos ([sources](public/icons/SOURCES.md)) |
| `slack-app-manifest.yaml` | Slack app definition (no secrets) |
| `docs/question-template.md` | Todoist comment format + nudge wording |
| `docs/AGENTS-BLOCK.md` | Paste-in block for CLAUDE.md / AGENTS.md / chat instructions |
| `docs/CONNECT-AGENTS.md` | Per-agent connection steps + support status |
| `docs/CHECKLIST.md` | **Everything still needed from Adi** |
| `scripts/smoke.mjs`, `scripts/oauth-smoke.mjs` | Post-deploy checks |
| `scripts/check-answer.mjs` | Poll helper for Claude Code / Codex: has Adi answered? (Todoist API) |

## `notify` tool

```json
{ "agent": "claude-code",
  "tasks": [{ "title": "Pick a database", "url": "https://app.todoist.com/app/task/123" }],
  "note": "optional one line" }
```
`agent` ∈ `claude-web | claude-duet | claude-code | chatgpt | codex | gemini | perplexity`. URLs must be https Todoist links. 1–20 tasks.
Posts *"Claude Code: 1 task needs your input"* with the links to `#agents-check-in`.

## Auth

- **OAuth 2.1** (ChatGPT, Claude web, Gemini, Perplexity): client registers (DCR or CIMD), Adi enters the password on `/authorize`.
  OAuth state (clients, grants, hashed tokens) is the only thing stored, in KV `OAUTH_KV`.
- **Static bearer** (Claude Code, Codex): `Authorization: Bearer <BEARER_TOKEN>`.

## Setup

### Slack
1. Apply `slack-app-manifest.yaml` to the app (renames it to Agent Check-in; scopes `chat:write`, `chat:write.customize`). Reinstall if Slack asks.
2. In `#agents-check-in`: `/invite @Agent Check-in`.
3. Channel → notification settings → **All new messages** (bot posts in a channel don't notify otherwise).

### Cloudflare
```bash
npm ci
npx wrangler deploy                         # creates the OAUTH_KV namespace automatically; prints the workers.dev URL
npx wrangler secret put SLACK_BOT_TOKEN
npx wrangler secret put AUTH_PASSWORD
openssl rand -base64 32 | tr -d '\n' | tee /dev/stderr | npx wrangler secret put BEARER_TOKEN   # keep the printed value for Claude Code / Codex
```
The public URL is taken from each request, so nothing needs editing after deploy. Set `PUBLIC_ORIGIN` only if you add a custom domain and want to pin it.

CI (`.github/workflows/deploy.yml`) runs typecheck + tests on every PR/push and deploys on push to `master` once
repo secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and repo variable `DEPLOY_ENABLED=true` are set.

### Connect agents
- **Claude Code:** `claude mcp add --transport http agent-check-in https://<worker>/mcp --header "Authorization: Bearer $AGENT_CHECKIN_TOKEN"`
- **Codex:** in `~/.codex/config.toml` add an `[mcp_servers.agent-check-in]` entry with `url = "https://<worker>/mcp"` and `bearer_token_env_var = "AGENT_CHECKIN_TOKEN"`.
- **Claude web / ChatGPT / Gemini / Perplexity:** add a custom connector with URL `https://<worker>/mcp`; sign in with the password.
- Then paste `docs/AGENTS-BLOCK.md` into the agent's instructions.

## Develop

```bash
npm test                      # unit + integration tests inside the Workers runtime (Slack mocked)
npm run typecheck
npx wrangler dev              # needs .dev.vars with dummy SLACK_BOT_TOKEN, AUTH_PASSWORD, BEARER_TOKEN
node scripts/smoke.mjs        # against wrangler dev
node scripts/oauth-smoke.mjs  # full OAuth flow against wrangler dev
```

Never commit or log the Slack token. `.dev.vars` is git-ignored.
