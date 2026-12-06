import { AGENT_KINDS } from "../../shared/agentKind";

const sessionId = { type: "string", description: "Birdsong session id" };

function tool(name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) {
  return { name, description, inputSchema: { type: "object", properties, required } };
}

/** Tools every session gets from Birdsong's MCP server; `callBirdsongTool` runs them. */
export const BIRDSONG_TOOLS = [
  tool(
    "list_sessions",
    "List the sessions in Birdsong's sidebar, pinned first, then newest. Returns up to `limit` of them and the total count. `home` marks the user's Home session, their personal space for todos and notes: send it things they want to keep, like \"add this to my todo\".",
    { limit: { type: "number", description: "Default 20" } },
  ),
  tool(
    "create_session",
    "Start a new agent session in the background, optionally with a first prompt. It is pinned at the top of the sidebar unless `pin` is false. Returns at once with the session; keep its id and track children by id, never by title.",
    {
      agent: { type: "string", enum: [...AGENT_KINDS] },
      cwd: { type: "string", description: "Absolute workspace path" },
      title: { type: "string" },
      pin: { type: "boolean", description: "Pin it at the top of the sidebar; default true" },
      prompt: { type: "string", description: "First prompt; returns without waiting for the reply" },
    },
    ["agent", "cwd"],
  ),
  tool(
    "send_prompt",
    "Send a prompt to another session. Returns once it is accepted, without waiting for the reply; a busy session steers or queues it. Keep working and collect replies later with wait_for_sessions.",
    { sessionId, text: { type: "string" } },
    ["sessionId", "text"],
  ),
  tool(
    "wait_for_sessions",
    "Wait until the sessions finish their current turns, up to timeoutSeconds (at most 45), then report each one's status and, once finished, its latest reply. Call again for any still running.",
    {
      sessionIds: { type: "array", items: { type: "string" } },
      timeoutSeconds: { type: "number", description: "Default and maximum 45" },
    },
    ["sessionIds"],
  ),
  tool(
    "stop_session",
    "Stop another session's current turn and call off any pending usage-limit resume. The turn keeps what it did so far. Returns the session's summary; a session that was not running is unchanged.",
    { sessionId },
    ["sessionId"],
  ),
  tool(
    "read_transcript",
    "Read a session's latest turns: each prompt and the final assistant reply.",
    { sessionId, last: { type: "number", description: "How many recent turns; default 1" } },
    ["sessionId"],
  ),
  tool(
    "update_session",
    "Rename, pin or unpin a session, including this one. Titles can be multiline, and URLs in them become links. Home can't be unpinned.",
    {
      sessionId: { ...sessionId, description: "Birdsong session id; defaults to this session" },
      title: { type: "string" },
      pinned: { type: "boolean", description: "Pin it at the top of the sidebar" },
    },
  ),
  tool(
    "snooze_session",
    "Snooze a pinned or unpinned session. Give exactly one of at, inMinutes, pullRequestUrl, or pullRequestApprovalUrl. When the snooze ends, Birdsong pins the session and sends the matching prompt, if given, led by the PR result. Can change a pending snooze. Pinning manually ends the snooze early. Home can be snoozed but stays pinned.",
    {
      sessionId: { ...sessionId, description: "Birdsong session id; defaults to this session" },
      at: { type: "string", description: "Future ISO 8601 date and time; without an offset it is the user's local time" },
      inMinutes: { type: "number", description: "Minutes from now" },
      pullRequestUrl: { type: "string", description: "GitHub pull request URL; waits for checks on the latest commit" },
      pullRequestApprovalUrl: { type: "string", description: "GitHub pull request URL; waits for approval" },
      prompt: { type: "string", description: "Prompt to send when a time or approval snooze ends; queued behind any running turn" },
      promptIfPassed: { type: "string", description: "With pullRequestUrl: prompt to send if the checks pass" },
      promptIfFailed: { type: "string", description: "With pullRequestUrl: prompt to send if the checks fail" },
    },
  ),
];
