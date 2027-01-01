import { AGENT_KINDS } from "../../shared/agentKind";
import type { AgentHealth } from "../../shared/agentHealth";
import type { AgentSignIn } from "../../shared/agentSignIn";
import type { AgentUpdateResult } from "../../shared/agentUpdateResult";
import type { AgentUpdates } from "../../shared/agentUpdates";
import type { AgentUsage } from "../../shared/agentUsage";
import type { UsageAgent } from "../../shared/usageAgent";
import type { UsageMeter } from "../../shared/usageMeter";
import type { UsageResetCredit } from "../../shared/usageResetCredit";
import type { UsagePage } from "../../shared/usagePage";
import type { FileChange } from "../../shared/fileChange";
import type { FindInSessionsHit } from "../../shared/findInSessionsHit";
import type { GitDiffFile } from "../../shared/gitDiff";
import type { ComposerDraft } from "../../shared/composerDraft";
import type { MessageBookmark } from "../../shared/messageBookmark";
import type { SessionBookmarkSnapshot } from "../../shared/sessionBookmarkSnapshot";
import type { CronInput } from "../../shared/cronInput";
import type { RemoteTurn } from "../remote/RemoteTurn";
import type { SessionState } from "../sessions/SessionState";
import type { SessionConfigPickers } from "../../shared/sessionConfigPickers";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

/**
 * Named response shapes referenced by route `response` fields in GET /.
 * `satisfies` keeps each field list in step with the shared types.
 */
export const controlResponseTypes = {
  Error: {
    error: "string — message (400 invalid input, 401 missing/wrong token, 404 unknown route, session or usage agent, 409 stale request or missing session folder)",
  },
  Session: {
    id: "string — Birdsong session id used in /sessions/:id routes",
    title: "string",
    agent: AGENT_KINDS.join(" | "),
    cwd: "string — absolute Session Folder path",
    sandbox: "optional { provider?, api?, repo, id?, setup?, deleted? } — Claude runs in an Agent 37 or Daytona sandbox; setup is the step (creating | installing | cloning) of a sandbox not ready yet, deleted sessions are read-only",
    workingFolders: "{ id, path }[] — ordered working folder roots; paths resolve symlinks",
    agentSessionId: "string | null — ACP agent session id (not the Birdsong id)",
    status: "idle | connecting | ready | running | error",
    error: "string | null — set when status is error",
    createdAt: "number — epoch ms",
    supportsSteering: "optional boolean",
    supportsFork: "optional boolean",
    supportsForkAtMessage: "optional boolean",
    slashCommands: "optional { name, description, hint? }[]",
    usage: "optional { used, size, cost?: { amount, currency } } — context window tokens",
    modelConfig: "optional { model?, effort?, speed?, modelValue?, effortValue?, speedValue?, faster? } — the agent's current model, reasoning effort and speed: display names and choice values; speed is absent when the model has none, and faster marks one above standard, which costs more",
    mcpServersOff: "optional string[] — MCP servers this session leaves out, by name; absent when it gets every one",
    cron: "optional boolean — started by a cron run",
    autoTitle: "optional boolean — title follows the agent's generated title until renamed",
    resumeAt: "optional number — epoch ms when a turn stopped by its usage limit continues by itself; a prompt or cancel clears it",
    snooze: 'optional { kind: "time", until: epoch ms } | { kind: "pullRequest", url, condition: PR condition key, label } | { kind: "issue", url, seenAt, label } | { kind: "session", sessionId, title } | { kind: "manual", group } — the pending snooze. Waking pins the session.',
    pullRequestUrls: "optional string[] — links associated with the session and suggested for PR snoozes",
    interrupted: "optional boolean — quitting interrupted this session mid-turn; a prompt clears it",
    promptSuggestion: "optional { id, text } — the agent's predicted next prompt (Claude, Codex); a new id per prediction; sending any prompt clears it",
    permissionRequest: "optional { requestId, title, detail?, options: { optionId, name, kind }[] } — the oldest tool call waiting for approval while agent permissions are set to Ask; answer it with POST /sessions/:id/permission",
    question: "optional { requestId, kind?: workflowApproval, message, fields: { key, kind: choice|text|number|integer|boolean, title?, description?, options?: { value, label, description? }[], multiple?, otherKey?, otherValue?, required? }[] } — a workflow approval or the oldest agent question waiting for the user; answer it with POST /sessions/:id/question",
    backgroundTasks: "optional { id, name, state: running | completed | failed | stopped | expired, startedAt, endedAt?, canStop, hasOutput, kind?: monitor, target?, webSocket?, expiresAt? }[] — commands and monitors the agent left running, oldest first, times in epoch ms; finished ones stay until cleared or the next message",
    unread: "optional boolean — a turn finished while the session was off screen",
    tags: "optional string[] — labels to filter the rail by; absent when there are none",
    workflow: "optional { name, step, steps, label, round?, rounds?, status: working | snoozed | waiting | paused | approval, actionId?, requiresApproval?, error?, sessionId?, done: { label, outcome?, round?, skipped? }[] } — sessionId names a separate session doing the step. Controls are available when actionId is present.",
    home: "optional boolean — the Home session: first in the rail, and it can't be closed or unpinned",
  } satisfies Record<keyof ReturnType<SessionState["sessionPayload"]>, string>,
  ConfigPickers: {
    options: "ConfigOption[] — selects in category model, thought_level (effort), speed or model_config (per-model setting)",
    modelConfig: "{ model?, effort?, speed?, modelValue?, effortValue?, speedValue?, faster? } | null — current model, effort and speed",
  } satisfies Record<keyof SessionConfigPickers, string>,
  ConfigOption: {
    id: "string — configId for POST /sessions/:id/config",
    name: "string",
    description: "optional string | null",
    category: "model | thought_level | speed | model_config",
    type: "select",
    currentValue: "string — value of the selected choice",
    options: "{ value, name, description? }[] or { group, name, options: { value, name, description? }[] }[]",
  },
  TranscriptTurn: {
    id: "string — the turnId returned by POST /sessions/:id/prompt",
    at: "number — epoch ms of the user message",
    status: "running | complete | stopped",
    user: "TranscriptItem — the prompt",
    assistant: "TranscriptItem | null — latest assistant reply (read .text)",
    events: "TranscriptItem[] — thoughts, tool calls, earlier assistant messages",
    fileChanges: "FileChange[] — aggregated from tool events",
  } satisfies Record<keyof TranscriptTurn, string>,
  TranscriptItem: {
    id: "string",
    role: "user | assistant | thought | tool | system | stopped | subagent | shell | voice | handoff",
    text: "string",
    at: "number — epoch ms",
    queued: "optional boolean — waiting behind an in-flight prompt",
    unsent: "optional string — a user message the agent never got: why, such as \"Couldn't send: …\"",
    todo: "optional waiting | sent — a message kept back when the session was created as a todo; the next one takes it along",
    toolCallId: "optional string",
    toolStatus: "optional string",
    toolTitle: "optional string",
    fileChanges: "optional FileChange[]",
    images: "optional string[] — saved image file names (tool rows)",
    subagentId: "optional string — subagent rows",
    exitCode: "optional number — a shell command's exit status (its output row)",
    link: "optional { label, url } — a Birdsong notice's pull request or issue; label is the part of text it links",
    handoffFrom: "optional { agent, agentSessionId } — a Continue with row: the agent session before the switch",
  } satisfies Record<keyof TranscriptItem, string>,
  ComposerDraft: {
    text: "string — unsent composer text, empty when cleared",
    revision: "number — increases when this session's draft changes",
  } satisfies Record<keyof ComposerDraft, string>,
  SessionBookmarkSnapshot: {
    bookmarks: "MessageBookmark[] — newest first",
    revision: "number — increases when this session's bookmarks change",
  } satisfies Record<keyof SessionBookmarkSnapshot, string>,
  MessageBookmark: {
    turnId: "string — transcript turn id",
    eventId: "string — exact message id within the turn",
    role: "user | assistant",
    preview: "string — clipped message text",
    at: "number — message timestamp in epoch ms",
  } satisfies Record<keyof MessageBookmark, string>,
  RemoteTurn: {
    id: "string — transcript turn id",
    at: "number — epoch ms when the turn started",
    status: "running | complete | stopped",
    user: "string — opening prompt or local activity label",
    userEventId: "optional string — opening prompt event id",
    agentStarted: "optional true — no user prompt for this turn",
    queued: "optional boolean — waiting behind an in-flight turn",
    assistant: "string | null — Markdown reply",
    assistantEventId: "optional string — latest reply event id",
    nonAgent: "optional true — local shell command, voice turn or Continue with divider",
    handoff: "optional true — Continue with moved the session to another agent; user names it",
    steers: "optional string[] — mid-turn steering messages",
    steerEventIds: "optional string[] — event ids in the same order as steers",
    activity: "optional string — running indicator",
    imageNames: "optional string[] — saved tool images",
  } satisfies Record<keyof RemoteTurn, string>,
  UsageAgent: {
    agent: AGENT_KINDS.join(" | ") + " — for GET /usage/:agent",
    name: "string — display name",
  } satisfies Record<keyof UsageAgent, string>,
  AgentUsage: {
    agent: AGENT_KINDS.join(" | "),
    name: "string — display name",
    plan: "optional string — e.g. Max, Plus",
    signIn: "optional AgentSignIn — the CLI's login; absent when it has no status command or the check failed",
    meters: "UsageMeter[] — limits, empty for agents that report none",
    notes: "string[] — usage that is not a limit, or where the limits live",
    resetCredits: "optional UsageResetCredit[] — earned resets that can be spent now (Codex only)",
    page: "optional UsagePage — link to the provider's usage settings",
    error: "optional string — why the read failed",
  } satisfies Record<keyof AgentUsage, string>,
  UsageResetCredit: {
    id: "string",
    title: "string — e.g. Full reset",
    expiresAt: "number — epoch ms when the reset expires",
  } satisfies Record<keyof UsageResetCredit, string>,
  UsageMeter: {
    label: "string — e.g. Session, Weekly",
    usedPercent: "number | null — 0–100, null when the agent reports no percentage",
    resetsAt: "number | null — epoch ms of the next reset",
    detail: "optional string — e.g. $4.20 left",
    partial: "optional true — limits only some models or extras, so the agent may still work once it is used up",
  } satisfies Record<keyof UsageMeter, string>,
  UsagePage: {
    url: "string — the agent's usage page",
    label: "optional string — link text, defaults to the URL without its scheme",
    hint: "optional string — how to reach the numbers on that page",
  } satisfies Record<keyof UsagePage, string>,
  AgentHealth: {
    agent: AGENT_KINDS.join(" | "),
    name: "string — display name",
    path: "optional string — absolute path of the CLI; absent when it is not installed",
    source: "optional string — how it was installed, e.g. Homebrew cask claude-code, npm @kilocode/cli",
    version: "optional string — from the CLI's --version",
    latestVersion: "optional string — latest release reported by the install source",
    requiredVersion: "optional string — the oldest version this Birdsong supports; present only when the installed one is older",
    updateAvailable: "optional boolean — whether the latest release is newer; absent when versions cannot be compared",
    adapterVersion: "optional string — the ACP adapter bundled with Birdsong (Claude Code, Codex, Pi)",
    signIn: "AgentSignIn",
    updateCommand: "optional string — what POST /agent-health/:agent/update runs; absent when Birdsong cannot update it",
    loginCommand: "string — run in a terminal on the Mac to sign in",
  } satisfies Record<keyof AgentHealth, string>,
  AgentSignIn: {
    state: "signedIn | signedOut | unknown — unknown when the CLI has no status command or the check failed",
    detail: "optional string — e.g. the account, or why the check failed",
    endsAt: "optional number — epoch ms by which the login ends and must be renewed (Claude Code only)",
    endsFrom: "optional number — epoch ms from which the login could end (Claude Code only)",
    expiry: "optional renews | never — the agent renews the login itself, or it doesn't expire; absent when unknown",
  } satisfies Record<keyof AgentSignIn, string>,
  AgentUpdateResult: {
    ok: "boolean — false when the update command failed",
    message: "string — the version change, unchanged version, or the end of the error output",
    health: "AgentHealth — read again after the update",
  } satisfies Record<keyof AgentUpdateResult, string>,
  AgentUpdates: {
    revision: "number — grows with every change, across restarts too",
    running: `(${AGENT_KINDS.join(" | ")})[] — agents with an update queued or running`,
    results: "(AgentUpdateResult & { revision: number })[] — each agent's latest finished update since launch, and the revision it finished at",
  } satisfies Record<keyof AgentUpdates, string>,
  Cron: {
    target: "optional new | home — new (default) starts a session; home sends the prompt to the Home chat",
    agent: `${AGENT_KINDS.join(" | ")} — absent for home crons`,
    modelValue: "optional string — the agent's model choice for new sessions; absent uses its default",
    effortValue: "optional string — the agent's effort choice for new sessions; absent uses its default",
    speedValue: "optional string — the agent's speed choice for new sessions; absent uses its default, and one the model doesn't offer is ignored",
    cron: "string — five-field schedule in local time, e.g. 0 9 * * 1-5",
    cwd: "string — absolute folder the cron session starts in; absent for home crons",
    enabled: "optional boolean — only true runs",
    pin: "optional boolean — true pins each run's new session",
    prompt: "string — required for prompt runs, optional input for workflows",
    workflow: "optional string — saved workflow name for new sessions only",
    title: "optional string — the new session's title; may include YYYY-MM-DD, HH:MM or H:MM; absent for home crons",
  } satisfies Record<keyof CronInput, string>,
  FileChange: {
    path: "string",
    kind: "created | updated | deleted | moved",
    oldText: "optional string | null",
    newText: "optional string | null",
    fromPath: "optional string — previous path of a moved file",
  } satisfies Record<keyof FileChange, string>,
  GitDiffFile: {
    path: "string — path relative to the worktree",
    oldPath: "optional string — previous path for renames or copies",
    status: "string — Git status letter",
    additions: "number",
    deletions: "number",
    binary: "boolean",
    untracked: "boolean",
    revision: "string — changes when the file's diff may have changed",
  } satisfies Record<keyof GitDiffFile, string>,
  FindInSessionsHit: {
    sessionId: "string",
    turnId: "string",
    eventId: "string",
    title: "string",
    agent: AGENT_KINDS.join(" | "),
    role: "user | assistant | thought | tool | system | stopped | subagent | shell | voice | handoff",
    snippet: "string — matched excerpt",
    at: "number — epoch ms",
  } satisfies Record<keyof FindInSessionsHit, string>,
};
