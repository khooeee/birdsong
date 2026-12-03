import { errorMessage } from "../../shared/errorMessage";
import { isReminderTurn } from "../../shared/isReminderTurn";
import type { SessionManager } from "../sessions/SessionManager";
import { parseCreateSession } from "../control/parseCreateSession";
import { addReminder } from "../reminders/addReminder";
import { cancelReminder } from "../reminders/cancelReminder";
import { listReminders } from "../reminders/listReminders";
import { localIsoTime } from "../reminders/localIsoTime";
import { iosInstallJobs } from "../ios/iosInstallJobs";
import { reminderSummary } from "./reminderSummary";
import { sessionSummary } from "./sessionSummary";
import { waitForSessions } from "./waitForSessions";

type Args = Record<string, unknown>;
type ToolResult = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

/** The sidebar can hold hundreds of sessions (sessionListMax); list only the top ones by default. */
const LIST_LIMIT = 20;

function text(args: Args, key: string): string {
  const value = args[key];
  if (typeof value !== "string" || !value.trim()) throw new Error(`${key} is required`);
  return value;
}

function optionalText(args: Args, key: string): string | undefined {
  const value = args[key];
  return typeof value === "string" && value.trim() ? value : undefined;
}

function optionalNumber(args: Args, key: string): number | undefined {
  const value = args[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** The session another tool acts on; prompting the caller itself is refused. */
function otherSession(callerId: string, args: Args): string {
  const sessionId = text(args, "sessionId");
  if (sessionId === callerId) throw new Error("That is this session; act on another one.");
  return sessionId;
}

function knownSession(sessions: SessionManager, args: Args): string {
  const sessionId = text(args, "sessionId");
  if (!sessions.getSession(sessionId)) throw new Error("Session not found");
  return sessionId;
}

async function run(sessions: SessionManager, callerId: string, name: string, args: Args, signal: AbortSignal) {
  const summary = (id: string) => {
    const session = sessions.getSessionPayload(id);
    if (!session) throw new Error("Session not found");
    return sessionSummary(session, callerId);
  };
  switch (name) {
    case "list_working_folders":
      return sessions.workingFolders.list(callerId);
    case "add_working_folder":
      return sessions.workingFolders.add(callerId, text(args, "path"));
    case "remove_working_folder":
      return sessions.workingFolders.remove(callerId, text(args, "folderId"));
    case "list_sessions": {
      const limit = Math.max(1, Math.floor(optionalNumber(args, "limit") ?? LIST_LIMIT));
      const { pinned, unpinned } = sessions.list();
      const all = [...pinned, ...unpinned];
      return {
        sessions: all.slice(0, limit).map((session) => ({
          ...sessionSummary(session, callerId),
          ...(pinned.includes(session) ? { pinned: true } : {}),
        })),
        total: all.length,
      };
    }
    case "create_session": {
      // Agents create children in the background; keep the user's current view.
      // Pin by default so children stay visible; POST /sessions keeps its unpinned default.
      const input = parseCreateSession({ ...args, pin: args.pin !== false });
      const session = await sessions.createSession(input, { focus: false });
      return summary(session.id);
    }
    case "send_prompt": {
      const sessionId = otherSession(callerId, args);
      const turnId = await sessions.enqueuePrompt(sessionId, text(args, "text"));
      return { sessionId, turnId };
    }
    case "wait_for_sessions": {
      const ids = Array.isArray(args.sessionIds) ? args.sessionIds.filter((id) => typeof id === "string") : [];
      if (ids.length === 0) throw new Error("sessionIds is required");
      // The caller is mid-turn while it waits, so waiting on itself never finishes.
      if (ids.includes(callerId)) throw new Error("sessionIds includes this session; wait on other ones.");
      return waitForSessions(sessions, ids, optionalNumber(args, "timeoutSeconds"), signal);
    }
    case "stop_session": {
      const sessionId = otherSession(callerId, args);
      if (!sessions.getSession(sessionId)) throw new Error("Session not found");
      await sessions.cancelPrompt(sessionId);
      return summary(sessionId);
    }
    case "read_transcript": {
      const sessionId = knownSession(sessions, args);
      const last = Math.max(1, Math.floor(optionalNumber(args, "last") ?? 1));
      const turns = (await sessions.getTranscript(sessionId)).slice(-last);
      return turns.map((turn) =>
        isReminderTurn(turn)
          ? { turnId: turn.id, reminder: turn.user.text }
          : { turnId: turn.id, status: turn.status, prompt: turn.user?.text ?? null, reply: turn.assistant?.text ?? null },
      );
    }
    case "update_session": {
      const sessionId = args.sessionId === undefined ? callerId : knownSession(sessions, args);
      const pinned = typeof args.pinned === "boolean" ? args.pinned : undefined;
      if (args.title === undefined && pinned === undefined) throw new Error("title or pinned is required");
      if (args.title !== undefined) sessions.renameSession(sessionId, text(args, "title").trim());
      if (pinned === true) sessions.pinSession(sessionId);
      if (pinned === false) sessions.unpinSession(sessionId);
      return { ...summary(sessionId), ...(pinned === undefined ? {} : { pinned }) };
    }
    case "set_reminder": {
      const reminder = await addReminder({
        message: text(args, "message"),
        at: args.at ?? undefined,
        inMinutes: optionalNumber(args, "inMinutes"),
        sessionId: callerId,
      });
      return reminderSummary(reminder, callerId);
    }
    case "list_reminders": {
      const { reminders, done, errors } = await listReminders();
      return {
        now: localIsoTime(new Date()),
        reminders: reminders.map((reminder) => reminderSummary(reminder, callerId)),
        done: done.map((reminder) => reminderSummary(reminder, callerId)),
        ...(errors.length ? { errors } : {}),
      };
    }
    case "cancel_reminder": {
      const cancelled = await cancelReminder(text(args, "id"));
      if (!cancelled) throw new Error("Reminder not found");
      return { cancelled: reminderSummary(cancelled, callerId) };
    }
    // Existing MCP clients may still have the original OTA tool names cached.
    case "start_ios_install_build":
    case "start_ios_ota_install": {
      const session = sessions.getSession(callerId);
      return iosInstallJobs.start({
        projectRoot: optionalText(args, "projectRoot"),
        buildHint: optionalText(args, "buildHint"),
        cwd: session?.cwd ?? "",
        folders: (session?.workingFolders ?? []).map((folder) => folder.path),
      });
    }
    case "ios_install_status":
    case "get_ios_ota_install_status":
      return iosInstallJobs.status(text(args, "jobId"));
    case "stop_ios_install":
    case "stop_ios_ota_install":
      return iosInstallJobs.stop(optionalText(args, "jobId"));
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

/** Run one Birdsong tool for the calling session; failures become tool errors the agent can read. */
export async function callBirdsongTool(
  sessions: SessionManager,
  callerId: string,
  name: string,
  args: Args,
  signal: AbortSignal,
): Promise<ToolResult> {
  try {
    const result = await run(sessions, callerId, name, args, signal);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  } catch (error) {
    return { content: [{ type: "text", text: errorMessage(error) }], isError: true };
  }
}
