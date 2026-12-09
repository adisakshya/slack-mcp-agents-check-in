import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { AGENT_IDS } from "./agents";
import { buildMessage, isTodoistUrl, postToSlack } from "./slack";
import type { Env } from "./env";

export function buildServer(env: Env, origin: string): McpServer {
  const server = new McpServer({ name: "agent-check-in", version: "0.1.0" });

  server.registerTool(
    "notify",
    {
      title: "Notify Adi",
      description:
        "Send Adi a short Slack nudge that one or more Todoist tasks need his input. " +
        "Post the question as a comment on each Todoist task FIRST; this tool only sends the nudge with links. " +
        "Adi answers in the Todoist task comments, not in Slack.",
      inputSchema: z.object({
        agent: z.enum(AGENT_IDS).describe("Which agent you are. Determines the sender name and logo in Slack."),
        tasks: z
          .array(
            z.object({
              title: z.string().min(1).max(200).describe("Todoist task title"),
              url: z.string().max(500).refine(isTodoistUrl, "Must be an https Todoist task URL").describe("Todoist task URL"),
            }),
          )
          .min(1)
          .max(20),
        note: z.string().max(200).optional().describe("Optional one-line context. Do not put the question here."),
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async (input) => {
      const payload = buildMessage(input, origin, env.SLACK_CHANNEL_ID);
      const result = await postToSlack(payload, env.SLACK_BOT_TOKEN);
      if (!result.ok) {
        return { isError: true, content: [{ type: "text", text: `Slack rejected the message: ${result.error}` }] };
      }
      return { content: [{ type: "text", text: `Sent: ${payload.text}` }] };
    },
  );

  return server;
}

export function mcpHandler(env: Env, origin: string) {
  return createMcpHandler(() => buildServer(env, origin), { route: "/mcp" });
}
