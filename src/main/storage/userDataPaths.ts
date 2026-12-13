import { app } from "electron";
import * as path from "node:path";

// Main sets Electron's userData path after imports run. Resolve it only when a path is requested.
function dataPath(name: string) {
  return () => path.join(app.getPath("userData"), name);
}

export const settingsDir = dataPath("settings");
export const sessionsDir = dataPath("sessions");

function settingsPath(name: string) {
  return () => path.join(settingsDir(), name);
}

function sessionPath(name: string) {
  return (sessionId: string) => path.join(sessionsDir(), sessionId, name);
}

export const statePath = settingsPath("birdsong.json");
export const keybindingsPath = settingsPath("keybindings.json");
export const themePath = settingsPath("theme.json");

/** Cron list shared by the in-app editor and scheduler; also editable by hand. */
export const cronsPath = settingsPath("crons.json");

/** Saved workflows; also editable by hand. */
export const workflowsPath = settingsPath("workflows.json");

/** Custom MCP servers for every session, in the common `mcpServers` format; also editable by hand. */
export const mcpServersPath = settingsPath("mcp.json");

export const sessionMetaPath = sessionPath("meta.json");
export const sessionDraftPath = sessionPath("draft.json");
export const sessionBookmarksPath = sessionPath("bookmarks.json");
export const sessionTranscriptPath = sessionPath("transcript.jsonl");
export const sessionVoiceMemoryPath = sessionPath("voice-memory.json");
export const subagentsDir = sessionPath("subagents");

export function subagentTranscriptPath(sessionId: string, subagentId: string): string {
  return path.join(subagentsDir(sessionId), `${subagentId.replace(/[^\w.-]/g, "_")}.jsonl`);
}

/** The session's file explorer tree and editor tabs. */
export const sessionExplorerPath = sessionPath("explorer.json");

export const ephemeralPath = dataPath("ephemeral.json");

/** Inworld API key, encrypted with safeStorage; never sent to the renderer. */
export const voiceKeyPath = dataPath("inworld-key.enc");

/** Metadata-only log of realtime server events during a voice call, for diagnosing reply streaming. */
export const voiceEventsLogPath = dataPath("voice-events.jsonl");

/** Explicit voice preferences stay on this Mac, outside portable settings. */
export const voicePreferencesPath = dataPath("voice-preferences.json");

/** The iOS app's control API bearer token; the name predates the separate local token and keeps pairings working. */
export const remoteTokenPath = dataPath("control-token.json");

/** APNs auth key (.p8), imported into app data and encrypted with safeStorage. */
export const apnsKeyEncPath = dataPath("apns-key.enc");

/** Firebase service account (JSON) for Android alerts, imported into app data and encrypted with safeStorage. */
export const fcmKeyEncPath = dataPath("fcm-key.enc");

/** Phones and tablets registered for a push when a turn finishes. */
export const pushDevicesPath = dataPath("push-devices.json");

/** Content-addressed images from tool results, shared by every session. */
export const imagesDir = dataPath("images");
