import type { IncomingMessage, ServerResponse } from "node:http";
import { AGENT_KINDS, isAgentKind } from "../../shared/agentKind";
import { orList } from "../../shared/orList";
import { toRemoteTurn } from "../remote/toRemoteTurn";
import { requireSession } from "../sessions/requireSession";
import type { SessionManager } from "../sessions/SessionManager";
import { submitComposerEntry } from "../sessions/submitComposerEntry";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";
import { applyTranscriptQuery } from "./transcriptQuery";

const SESSION_PATH =
  /^\/sessions\/([^/]+)(?:\/(prompt|shell|cancel|close|transcript|rename|pin|unpin|read|unread|fork|config|continue|reopen))?$/;

/** Reads one session, or acts on it: `/sessions/:id` and `/sessions/:id/:action`. Returns false for any other request. */
export async function handleSessionRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  url: URL,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const match = SESSION_PATH.exec(pathname);
  if (!match) return false;
  const sessionId = decodeURIComponent(match[1]!);
  const action = match[2];
  const reply = method === "GET" ? await read(sessions, sessionId, action, url.searchParams)
    : method === "POST" && action ? await act(sessions, sessionId, action, url.searchParams, () => readJson(req))
    : undefined;
  if (reply === undefined) return false;
  sendJson(res, 200, reply);
  return true;
}

/** What a GET answers with; undefined when there is no such route. */
async function read(sessions: SessionManager, sessionId: string, action: string | undefined, query: URLSearchParams) {
  switch (action) {
    case undefined: {
      await sessions.workingFolders.pruneMissing(sessionId);
      const session = sessions.getSessionPayload(sessionId);
      if (!session) throw new Error("Session not found");
      return session;
    }
    case "transcript": {
      const turns = applyTranscriptQuery(await sessions.getTranscript(sessionId), query);
      return { sessionId, turns: query.get("format") === "remote" ? turns.map(toRemoteTurn) : turns };
    }
    case "config":
      requireSession(sessions, sessionId);
      return await sessions.config.pickers(sessionId);
    default:
      return undefined;
  }
}

/** What a POST answers with, after doing it; undefined when there is no such route. */
async function act(
  sessions: SessionManager,
  sessionId: string,
  action: string,
  query: URLSearchParams,
  readBody: () => Promise<Record<string, unknown>>,
) {
  switch (action) {
    case "prompt": {
      const { text, draftRevision } = await readBody();
      if (typeof text !== "string" || !text.trim()) throw new Error("text is required");
      const turnId = await submitComposerEntry(sessions, sessionId, { prompt: text }, draftRevision);
      return { sessionId, turnId, ok: true };
    }
    case "shell": {
      const { command, draftRevision } = await readBody();
      if (typeof command !== "string" || !command.trim()) throw new Error("command is required");
      requireSession(sessions, sessionId);
      const turnId = await submitComposerEntry(sessions, sessionId, { command }, draftRevision);
      return { sessionId, turnId, ok: true };
    }
    case "rename": {
      const body = await readBody();
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) throw new Error("title is required");
      requireSession(sessions, sessionId);
      sessions.renameSession(sessionId, title);
      return { sessionId, title, ok: true };
    }
    case "config": {
      const { configId, value } = await readBody();
      if (typeof configId !== "string" || typeof value !== "string") throw new Error("configId and value are required");
      requireSession(sessions, sessionId);
      return await sessions.config.setOption(sessionId, configId, value);
    }
    case "continue": {
      const { agent } = await readBody();
      if (!isAgentKind(agent)) throw new Error(`agent must be ${orList(AGENT_KINDS)}`);
      requireSession(sessions, sessionId);
      // Like POST /sessions, keep the user's current view on the Mac.
      return await sessions.continueWith(sessionId, agent, { view: null });
    }
    case "pin":
      requireSession(sessions, sessionId);
      sessions.pinSession(sessionId);
      return { sessionId, pinned: true, ok: true };
    case "unpin":
      requireSession(sessions, sessionId);
      sessions.unpinSession(sessionId, { stopAgent: query.get("stopAgent") === "true" });
      return { sessionId, pinned: false, ok: true };
    case "read":
    case "unread": {
      requireSession(sessions, sessionId);
      const unread = action === "unread";
      sessions.setSessionUnread(sessionId, unread);
      return { sessionId, unread, ok: true };
    }
    case "fork":
      // Like POST /sessions, keep the user's current view on the Mac.
      return await sessions.forkSession(sessionId, undefined, { view: null });
    case "cancel":
      await sessions.shell.stop(sessionId);
      return { sessionId, ok: true };
    case "close":
      await sessions.closeSession(sessionId);
      return { sessionId, ok: true };
    case "reopen": {
      const session = await sessions.reopenSession(sessionId);
      if (!session) throw new Error("Session not found");
      return session;
    }
    default:
      return undefined;
  }
}
