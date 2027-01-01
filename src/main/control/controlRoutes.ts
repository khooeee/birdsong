import * as fs from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { controlCatalogJson } from "./controlCatalogJson";
import { parseCreateSession } from "./parseCreateSession";
import { handleAnswerRequest } from "./answerRoutes";
import { handleBackgroundTaskRequest } from "./backgroundTaskRoutes";
import { handleDraftRequest } from "./draftRoutes";
import { handleBookmarkRequest } from "./bookmarkRoutes";
import { handlePullRequestRequest } from "./pullRequestRoutes";
import { handleSessionRequest } from "./sessionRoutes";
import { handleSnoozeRequest } from "./snoozeRoutes";
import { handleTagRequest } from "./tagRoutes";
import { handleUsageRequest } from "./usageRoutes";
import { handleWorkflowRequest } from "./workflowRoutes";
import { handleHomeRequest } from "./homeRoutes";
import { readJson } from "./readJson";
import { isMissingFolder } from "../files/isMissingFolder";
import { sendJson } from "./sendJson";
import { errorMessage } from "../../shared/errorMessage";
import { availableAgents } from "../acp/availableAgents";
import { sessionMcpChoices } from "../mcp/sessionMcpChoices";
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

    if (await handleUsageRequest(res, method, pathname)) return;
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

    if (await handleSessionRequest(req, res, method, url, pathname, sessions)) return;
    return sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    const msg = errorMessage(err);
    const status = /not found|no session/i.test(msg) ? 404 : 400;
    return sendJson(res, status, { error: msg });
  }
}
