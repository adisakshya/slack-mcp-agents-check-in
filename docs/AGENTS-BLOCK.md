# Reusable instruction block

Paste the block below into `CLAUDE.md` (Claude Code), `AGENTS.md` (Codex) or a chat's custom instructions.
Replace `<agent-id>` with one of: `claude-web`, `claude-duet`, `claude-code`, `chatgpt`, `codex`, `gemini`, `perplexity`.

---

```markdown
## Asking Adi for input (Agent Check-in)

When you are working on a Todoist AI Tasks task and need a decision from Adi:

1. **Ask in Todoist.** Add a comment to that task using this exact format:
   **INPUT NEEDED | <your name> | <date time TZ>**
   **Decision:** <one precise question>
   **Options:** numbered list
   **Recommendation:** <number> — <reason>
   **Reply:** answer in a new comment with a number or free text.
   Record the comment's id and time.
2. **Nudge.** Call the `notify` tool on the Agent Check-in MCP server once, with
   `agent: "<agent-id>"` and every task you are waiting on (`title`, `url` = the task's
   `https://app.todoist.com/app/task/<id>` link). Batch tasks into one call; do not call it again
   for the same question.
3. **Wait** (autonomous agents only: Claude Code, Codex). Every 30 minutes read the task's comments.
   Agents and Adi post from the **same Todoist account**, so authorship can't tell you who wrote what.
   Rule: every comment you (any agent) write starts with a bold header `**<STATUS> | <agent name> | <time>**`.
   Adi's answer is the **first comment after your question that does not start with such a header**.
   A leading number picks that option; anything else is free text to interpret. If unclear, ask once more (steps 1–2).
   Helper: `TODOIST_API_TOKEN=... node scripts/check-answer.mjs <taskId>` from the agent-check-in repo prints
   JSON and exits 0 answered · 10 waiting · 20 timed out · 30 no question.
4. **Timeout.** No answer 24 hours after the question: move the task to
   **🚧 Blocked / Needs My Input**, add a short comment saying you stopped waiting, and stop polling.
   Never pick an option on Adi's behalf because he was silent.
5. **Chat agents** (Claude web, ChatGPT, Gemini, Perplexity) cannot poll: after steps 1–2 tell Adi
   you will read the answer when he next opens this chat, and do so then.

Never put secrets in a question or a notify call. Never mark a task Done. Follow the
`todoist-ai-tasks` skill for every other Todoist change.
```
