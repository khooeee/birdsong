import * as fs from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { submitComposerEntry } from "../sessions/submitComposerEntry";
import { controlCatalogJson } from "./controlCatalogJson";
import { toRemoteTurn } from "../remote/toRemoteTurn";
import { applyTranscriptQuery } from "./transcriptQuery";
import { parseCreateSession } from "./parseCreateSession";
import { handleAnswerRequest } from "./answerRoutes";
import { handleBackgroundTaskRequest } from "./backgroundTaskRoutes";
import { handleDraftRequest } from "./draftRoutes";
import { handleBookmarkRequest } from "./bookmarkRoutes";
import { handlePullRequestRequest } from "./pullRequestRoutes";
import { handleSnoozeRequest } from "./snoozeRoutes";
import { handleTagRequest } from "./tagRoutes";
import { handleWorkflowRequest } from "./workflowRoutes";
import { handleHomeRequest } from "./homeRoutes";
import { readJson } from "./readJson";
import { isMissingFolder } from "../files/isMissingFolder";
import { sendJson } from "./sendJson";
import { errorMessage } from "../../shared/errorMessage";
import { AGENT_KINDS, isAgentKind } from "../../shared/agentKind";
import { orList } from "../../shared/orList";
import { availableAgents } from "../acp/availableAgents";
import { sessionMcpChoices } from "../mcp/sessionMcpChoices";
import { usageAgents } from "../usage/usageAgents";
import { readAgentUsage } from "../usage/readAgentUsage";
import { consumeCodexResetCredit } from "../usage/codex/consumeCodexResetCredit";
import { handleFileRequest } from "./fileRoutes";
import { handleDiagramRequest } from "./diagramRoutes";
import { handleDiffRequest } from "./diffRoutes";
import { handleScheduleRequest } from "./scheduleRoutes";
import { handleAgentHealthRequest } from "./agentHealthRoutes";
import { handleImageDownload, handleImageUpload } from "./imageRoutes";

/** Route one control API HTTP request to SessionManager; `authorized` says its bearer token was accepted. */
export async function handleControlRequest(
  req: IncomingMessage,
  res: ServerResponse,
  authorized: boolean,
  baseUrl: string,
  sessions: SessionManager,
): Promise<void> {
  try {
    const url = new URL(req.url ?? "/", baseUrl);
    const method = (req.method ?? "GET").toUpperCase();
    const pathname = url.pathname.replace(/\/$/, "") || "/";

    if (method === "GET" && pathname === "/") {
      return sendJson(res, 200, controlCatalogJson(baseUrl, "Use token from control.json; it changes every launch, so re-read it on a 401. Never commit it."));
    }

    if (!authorized) return sendJson(res, 401, { error: "Unauthorized" });

    if (await handleDraftRequest(req, res, method, pathname, sessions.composerDrafts)) return;
    if (await handleBookmarkRequest(req, res, method, pathname, sessions.bookmarks)) return;
    if (await handleAnswerRequest(req, res, method, pathname, sessions)) return;
    if (await handleBackgroundTaskRequest(res, method, pathname, sessions)) return;
    if (await handlePullRequestRequest(req, res, method, pathname, sessions)) return;
    if (await handleSnoozeRequest(req, res, method, pathname, url.searchParams, sessions)) return;
    if (await handleTagRequest(req, res, method, pathname, sessions)) return;
    if (await handleWorkflowRequest(req, res, method, pathname, sessions)) return;
    if (await handleDiagramRequest(req, res, method, pathname)) return;
    if (await handleHomeRequest(req, res, method, pathname, sessions)) return;

    if (method === "GET" && pathname === "/sessions") {
      return sendJson(res, 200, sessions.list());
    }

    if (method === "GET" && pathname === "/agents") {
      return sendJson(res, 200, await availableAgents());
    }

    if (method === "GET" && pathname === "/agent-order") {
      return sendJson(res, 200, sessions.getSettings().agentOrder);
    }

    if (method === "GET" && pathname === "/usage") {
      return sendJson(res, 200, await usageAgents());
    }

    const usageMatch = /^\/usage\/([^/]+)$/.exec(pathname);
    if (method === "GET" && usageMatch) {
      const agent = decodeURIComponent(usageMatch[1]!);
      const usage = isAgentKind(agent) ? await readAgentUsage(agent) : undefined;
      return usage ? sendJson(res, 200, usage) : sendJson(res, 404, { error: `No usage for ${agent}` });
    }

    const resetMatch = /^\/usage\/([^/]+)\/reset-credits\/([^/]+)$/.exec(pathname);
    if (method === "POST" && resetMatch) {
      const agent = decodeURIComponent(resetMatch[1]!);
      if (agent !== "codex") return sendJson(res, 404, { error: `No reset credits for ${agent}` });
      const outcome = await consumeCodexResetCredit(decodeURIComponent(resetMatch[2]!));
      return sendJson(res, 200, { outcome });
    }

    if (await handleScheduleRequest(req, res, method, pathname)) return;
    if (await handleAgentHealthRequest(res, method, url, pathname, sessions)) return;

    if (method === "GET" && pathname === "/recent-folders") {
      return sendJson(res, 200, sessions.recentFolders());
    }

    if (method === "GET" && pathname === "/mcp-servers") {
      return sendJson(res, 200, await sessionMcpChoices());
    }

    if (method === "POST" && pathname === "/session-config") {
      const { agent, cwd, mcpServersOff, modelValue } = parseCreateSession(await readJson(req));
      const last = sessions.getSettings().lastAgentConfig?.[agent];
      const config = modelValue === undefined ? last : { modelValue, speedValue: last?.speedValue };
      return sendJson(res, 200, await sessions.newSessionDraft.preview(agent, cwd, config ?? {}, mcpServersOff));
    }

    if (method === "POST" && pathname === "/sessions") {
      const body = await readJson(req);
      const input = parseCreateSession(body);
      // 409 lets the phone ask before creating the folder, then retry with createFolder.
      if (await isMissingFolder(input.cwd)) {
        if (body.createFolder !== true) return sendJson(res, 409, { error: `Folder does not exist: ${input.cwd}` });
        await fs.mkdir(input.cwd, { recursive: true });
      }
      // Keep the Mac's current view when a phone starts a session.
      const session = await sessions.createSession({ ...input, rememberConfig: true }, { view: null });
      return sendJson(res, 200, sessions.getSessionPayload(session.id) ?? session);
    }

    const fileMatch = /^\/sessions\/([^/]+)\/(files|file)$/.exec(pathname);
    if (fileMatch) {
      const target = fileMatch[2] as "files" | "file";
      return await handleFileRequest(req, res, method, url, decodeURIComponent(fileMatch[1]!), target, sessions);
    }

    const imageMatch = /^\/sessions\/([^/]+)\/images$/.exec(pathname);
    if (method === "POST" && imageMatch) {
      return await handleImageUpload(req, res, decodeURIComponent(imageMatch[1]!), sessions);
    }

    // Saved transcript image bytes; names are content hashes from `GET /sessions/:id/transcript`.
    const imageNameMatch = /^\/images\/([^/]+)$/.exec(pathname);
    if (method === "GET" && imageNameMatch) {
      return await handleImageDownload(res, decodeURIComponent(imageNameMatch[1]!));
    }

    const diffMatch = /^\/sessions\/([^/]+)\/diff(\/patch)?$/.exec(pathname);
    if (method === "GET" && diffMatch) {
      return await handleDiffRequest(res, url, decodeURIComponent(diffMatch[1]!), !!diffMatch[2], sessions);
    }

    const sessionMatch =
      /^\/sessions\/([^/]+)(?:\/(prompt|shell|cancel|close|transcript|rename|pin|unpin|read|unread|fork|config|continue|reopen))?$/.exec(pathname);
    if (!sessionMatch) return sendJson(res, 404, { error: "Not found" });
    const sessionId = decodeURIComponent(sessionMatch[1]!);
    const action = sessionMatch[2];

    if (method === "GET" && !action) {
      await sessions.workingFolders.pruneMissing(sessionId);
      const session = sessions.getSessionPayload(sessionId);
      if (!session) return sendJson(res, 404, { error: "Session not found" });
      return sendJson(res, 200, session);
    }
    if (method === "GET" && action === "transcript") {
      const turns = applyTranscriptQuery(await sessions.getTranscript(sessionId), url.searchParams);
      return sendJson(res, 200, {
        sessionId,
        turns: url.searchParams.get("format") === "remote" ? turns.map(toRemoteTurn) : turns,
      });
    }
    if (method === "POST" && action === "prompt") {
      const body = await readJson(req);
      const text = typeof body.text === "string" ? body.text : "";
      if (!text.trim()) return sendJson(res, 400, { error: "text is required" });
      const turnId = await submitComposerEntry(sessions, sessionId, { prompt: text }, body.draftRevision);
      return sendJson(res, 200, { sessionId, turnId, ok: true });
    }
    if (method === "POST" && action === "shell") {
      const body = await readJson(req);
      const command = typeof body.command === "string" ? body.command : "";
      if (!command.trim()) return sendJson(res, 400, { error: "command is required" });
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      const turnId = await submitComposerEntry(sessions, sessionId, { command }, body.draftRevision);
      return sendJson(res, 200, { sessionId, turnId, ok: true });
    }
    if (method === "POST" && action === "rename") {
      const body = await readJson(req);
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) return sendJson(res, 400, { error: "title is required" });
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      sessions.renameSession(sessionId, title);
      return sendJson(res, 200, { sessionId, title, ok: true });
    }
    if (method === "GET" && action === "config") {
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      return sendJson(res, 200, await sessions.config.pickers(sessionId));
    }
    if (method === "POST" && action === "config") {
      const body = await readJson(req);
      const { configId, value } = body;
      if (typeof configId !== "string" || typeof value !== "string") {
        return sendJson(res, 400, { error: "configId and value are required" });
      }
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      return sendJson(res, 200, await sessions.config.setOption(sessionId, configId, value));
    }
    if (method === "POST" && action === "continue") {
      const body = await readJson(req);
      if (!isAgentKind(body.agent)) return sendJson(res, 400, { error: `agent must be ${orList(AGENT_KINDS)}` });
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      // Like POST /sessions, keep the user's current view on the Mac.
      return sendJson(res, 200, await sessions.continueWith(sessionId, body.agent, { view: null }));
    }
    if (method === "POST" && (action === "pin" || action === "unpin")) {
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      const pinned = action === "pin";
      if (pinned) sessions.pinSession(sessionId);
      else sessions.unpinSession(sessionId, { stopAgent: url.searchParams.get("stopAgent") === "true" });
      return sendJson(res, 200, { sessionId, pinned, ok: true });
    }
    if (method === "POST" && (action === "read" || action === "unread")) {
      if (!sessions.getSession(sessionId)) return sendJson(res, 404, { error: "Session not found" });
      const unread = action === "unread";
      sessions.setSessionUnread(sessionId, unread);
      return sendJson(res, 200, { sessionId, unread, ok: true });
    }
    if (method === "POST" && action === "fork") {
      // Like POST /sessions, keep the user's current view on the Mac.
      return sendJson(res, 200, await sessions.forkSession(sessionId, undefined, { view: null }));
    }
    if (method === "POST" && action === "cancel") {
      await sessions.shell.stop(sessionId);
      return sendJson(res, 200, { sessionId, ok: true });
    }
    if (method === "POST" && action === "close") {
      await sessions.closeSession(sessionId);
      return sendJson(res, 200, { sessionId, ok: true });
    }
    if (method === "POST" && action === "reopen") {
      const session = await sessions.reopenSession(sessionId);
      if (!session) return sendJson(res, 404, { error: "Session not found" });
      return sendJson(res, 200, session);
    }

    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    const msg = errorMessage(err);
    const status = /not found|no session/i.test(msg) ? 404 : 400;
    return sendJson(res, status, { error: msg });
  }
}
