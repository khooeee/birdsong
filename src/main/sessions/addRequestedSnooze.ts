import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import { isRecord } from "../../shared/isRecord";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { SNOOZE_TYPES, type SnoozeType } from "../../shared/snoozeTypes";
import type { SessionManager } from "./SessionManager";

type Fields = Record<string, unknown>;

// Only old clients need these aliases. New types always use { type, inputs }.
const legacy: Record<string, [SnoozeType["type"], string]> = {
  at: ["time", "at"],
  inMinutes: ["time", "inMinutes"],
  afterSessionId: ["session", "afterSessionId"],
  group: ["manual", "group"],
  pullRequestUrl: ["github.checks", "url"],
  pullRequestApprovalUrl: ["github.approval", "url"],
  pullRequestMergeUrl: ["github.merge", "url"],
  pullRequestCommitStatusUrl: ["github.commitStatus", "url"],
};

function trigger(fields: Fields) {
  const keys = Object.keys(legacy).filter((key) => fields[key] !== undefined);
  if (fields.type !== undefined || fields.inputs !== undefined) {
    if (keys.length) throw new Error("Give type and inputs or one legacy snooze field, not both.");
    if (!isRecord(fields.inputs)) throw new Error("Give the snooze inputs as an object.");
    return { type: fields.type, inputs: fields.inputs };
  }
  if (keys.length !== 1) throw new Error("Give exactly one snooze trigger using type and inputs.");
  const [type, input] = legacy[keys[0]];
  return { type, inputs: { [input]: fields[keys[0]] } };
}

/** All interactive, HTTP and MCP requests go through this gate. Existing workflows use the scheduler directly. */
export async function addRequestedSnooze(sessions: SessionManager, sessionId: string, fields: Fields) {
  const { type, inputs } = trigger(fields);
  const entry = SNOOZE_TYPES.find((item) => item.type === type);
  if (!entry) throw new Error("Unknown snooze type. Check the available snooze types.");
  if (!enabledSnoozeTypes(sessions.getSettings().snoozeTypes).includes(entry)) {
    throw new Error(`Snooze type "${entry.type}" is disabled in Settings → Scheduling → Snoozes.`);
  }
  const keys = Object.keys(inputs);
  if (keys.length !== 1 || !Object.hasOwn(entry.inputs, keys[0])) {
    throw new Error(`Give exactly one input for ${entry.type}: ${Object.keys(entry.inputs).join(" or ")}.`);
  }
  const { rememberPullRequest } = fields;
  if (rememberPullRequest !== undefined && typeof rememberPullRequest !== "boolean") {
    throw new Error("rememberPullRequest must be a boolean");
  }
  const snoozes = sessions.snoozes;
  let snooze: SessionSnooze;
  switch (entry.kind) {
    case "manual":
      snooze = await snoozes.snoozeInGroup(sessionId, inputs.group);
      break;
    case "session":
      snooze = await snoozes.snoozeAfterSession(sessionId, inputs.afterSessionId);
      break;
    case "pullRequest":
      snooze = await snoozes.snoozeForPullRequest(sessionId, inputs.url, entry.key, rememberPullRequest);
      break;
    case "issue":
      snooze = await snoozes.snoozeForIssue(sessionId, inputs.url);
      break;
    case "time": {
      const { at, inMinutes } = inputs;
      if (inMinutes !== undefined && typeof inMinutes !== "number") throw new Error("inMinutes must be a number");
      snooze = await snoozes.snooze(sessionId, at, inMinutes);
      break;
    }
  }
  return {
    snooze,
    pending: sessions.getSession(sessionId)?.snooze === snooze,
    pinned: sessions.list().pinned.some((session) => session.id === sessionId),
  };
}
