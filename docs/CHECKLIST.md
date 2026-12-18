# What I need from Adi

Everything below is blocked only on you. All code, tests and docs that could be done without it are done.
Tick items as you go; I'll pick up from whatever is ticked. **Never paste a secret into chat.**

## 1. Unblock deploy (Agent Check-in 6) — ~10 min
- [ ] **Cloudflare API token** — dash.cloudflare.com → My Profile → API Tokens → Create → template *Edit Cloudflare Workers*
      (needs Workers Scripts:Edit, Workers KV Storage:Edit, Account Settings:Read). Give it to me by **one** of:
  - [ ] **A. This Claude Code environment** (deploy from session): claude.ai → Code → Environments → `slack-mcp-agents-check-in` → Network secrets → host `api.cloudflare.com`, Authorization: Bearer. *(Or say "send the credential form again".)*
  - [ ] **B. GitHub** (deploy from CI): repo → Settings → Secrets and variables → Actions → secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variable `DEPLOY_ENABLED` = `true`.
- [ ] **Cloudflare Account ID** — paste in chat (not secret). Only needed for option A if you have more than one account.

## 2. Worker secrets (after first deploy) — ~3 min, needs a terminal or the CF dashboard
Dashboard: Workers & Pages → agent-check-in → Settings → Variables and Secrets → Add (type Secret):
- [ ] `SLACK_BOT_TOKEN` — the rotated `xoxb-` token
- [ ] `AUTH_PASSWORD` — the password for the connector sign-in page (long; a password manager entry)
- [ ] `BEARER_TOKEN` — random 32+ chars (`openssl rand -base64 32`); keep a copy for step 4

## 3. Slack — ~3 min
- [ ] App config → App Manifest → paste `slack-app-manifest.yaml` → Save (renames to Agent Check-in; reinstall if asked)
- [ ] In #agents-check-in: `/invite @Agent Check-in`
- [ ] #agents-check-in → notifications → **All new messages** (otherwise nudges are silent)

## 4. Agent environments (Agent Check-in 7) — when convenient
- [ ] Claude Code environment: env var `AGENT_CHECKIN_TOKEN` = the bearer token (I can request it via the secure form instead — just say so)
- [ ] Codex: same env var; enable internet access; allowlist the Worker host + `api.todoist.com`
- [ ] Todoist API token for Codex (`TODOIST_API_TOKEN`) — Claude Code already has the Todoist connector
- [ ] Add the custom connector in Claude web, ChatGPT, Gemini, Perplexity (needs your login + the password) — steps in `CONNECT-AGENTS.md`

## 5. Decisions / answers
- [ ] **ChatGPT plan?** Reports say Plus/Pro custom connectors may be read-only; `notify` writes. If you're on Plus/Pro we test and see; fallback is skipping ChatGPT.
- [ ] **Gemini plan?** Custom apps reportedly need Google AI Pro/Ultra on a personal account.
- [ ] **Merge:** OK to open a PR from `claude/epic-planck-5lyfh6` to `master` now (CI runs tests; deploy stays off until `DEPLOY_ENABLED`)?
- [ ] **Review** Agent Check-in 8 (question template) and 9 (agent block) in Needs My Review.
