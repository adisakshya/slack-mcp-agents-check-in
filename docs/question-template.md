# Question template

Agents post this as a **comment on the Todoist task** that needs input. It matches the
`Input Needed` block in the AI Tasks operating guide, plus a reply line so Adi can answer by number.

```markdown
**INPUT NEEDED | <Agent name> | <YYYY-MM-DD HH:MM TZ>**

**Decision:** <one precise question>

**Options:**
1. <option one>
2. <option two>
3. <option three, if any>

**Recommendation:** <option number> — <one-line reason>

**Reply:** answer in a new comment with a number (e.g. `2`) or free text.
Default if no answer in 24 h: task moves to Blocked / Needs My Input; I stop.
```

Rules
- The bold `**INPUT NEEDED | <Agent> | <time>**` header is mandatory: agents and Adi share one Todoist account,
  so a comment **without** an agent header is how an answer is recognised. Adi: just reply normally, no header.
- One decision per comment. Several open decisions on one task = several comments, each numbered.
- Never put secrets, tokens or personal data in the question.
- The Slack nudge carries only the task title and link; the question stays in Todoist.

## Slack nudge wording

Sent by the `notify` tool; agents don't write it.

> **Claude Code: 3 tasks need your input**
> • <Task title 1>
> • <Task title 2>
> • <Task title 3>
> _optional one-line note_

Sender name and logo are the agent's official ones (`Claude`, `Claude Code`, `ChatGPT`, `Codex`, `Gemini`, `Perplexity`).
