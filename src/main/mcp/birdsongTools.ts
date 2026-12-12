import { AGENT_KINDS } from "../../shared/agentKind";

const sessionId = { type: "string", description: "Birdsong session id" };
const tags = { type: "array", items: { type: "string" } };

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
      tags: { ...tags, description: "Short labels the user can filter the sidebar by" },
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
    "Rename, tag, pin or unpin a session, including this one. Titles can be multiline, and URLs in them become links. Home can't be unpinned.",
    {
      sessionId: { ...sessionId, description: "Birdsong session id; defaults to this session" },
      title: { type: "string" },
      tags: {
        ...tags,
        description: "Replaces all of the session's tags, short labels the user can filter the sidebar by; [] clears them",
      },
      pinned: { type: "boolean", description: "Pin it at the top of the sidebar" },
    },
  ),
  tool(
    "snooze_session",
    "Snooze a pinned or unpinned session. A session has one snooze: snoozing again replaces it and drops its prompt unsent. Give exactly one of at, inMinutes, pullRequestUrl, pullRequestApprovalUrl, pullRequestMergeUrl, pullRequestCommitStatusUrl, afterSessionId, or group. When the snooze ends, Birdsong pins the session. Automatic triggers can also send a prompt, led by the PR result or by how the other session ended. Returns the snooze and whether it is still pending. Pinning or cancel_snooze cancels it. Home can be snoozed but stays pinned.",
    {
      sessionId: { ...sessionId, description: "Birdsong session id; defaults to this session" },
      at: { type: "string", description: "Future ISO 8601 date and time; without an offset it is the user's local time" },
      inMinutes: { type: "number", description: "Minutes from now" },
      pullRequestUrl: { type: "string", description: "GitHub pull request URL; waits for checks on the latest commit" },
      pullRequestApprovalUrl: { type: "string", description: "GitHub pull request URL; waits for approval" },
      pullRequestMergeUrl: { type: "string", description: "GitHub pull request URL; waits until it is merged or closed" },
      pullRequestCommitStatusUrl: { type: "string", description: "GitHub pull request URL; waits until the combined commit status on its merge commit leaves pending" },
      afterSessionId: {
        type: "string",
        description: "Another Birdsong session's id; waits until it finishes its running and queued turns, or ends at once if it is idle. Its prompt is not sent if that session is closed first",
      },
      group: { type: "string", description: "Snooze in this named group until it is explicitly woken" },
      prompt: { type: "string", description: "For automatic triggers, queues behind any running turn when the snooze ends" },
    },
  ),
  tool(
    "wake_snooze_group",
    "Wake a named snooze group and pin every session in it. list_sessions shows the group in each session's snooze. Returns the IDs of the sessions woken.",
    { group: { type: "string", description: "Name of the snoozed group to wake" } },
    ["group"],
  ),
  tool(
    "cancel_snooze",
    "Cancel a session's snooze without sending its prompt, and pin the session. list_sessions shows each session's snooze.",
    {
      sessionId: { ...sessionId, description: "Birdsong session id; defaults to this session" },
    },
  ),
  tool(
    "finish_step",
    "End the workflow step this session is doing. Only call it when a workflow step's prompt tells you to, once the step is done. Don't call it while you wait for something or need the user. Birdsong uses the submitted result to request any required approval or run the next step. End your turn after submitting it.",
    {
      outcome: { type: "string", description: "What the step ended as, when its prompt lists outcomes" },
      result: { type: "string", description: "Short result for the next step, with any pull request URL" },
    },
    ["result"],
  ),
];
