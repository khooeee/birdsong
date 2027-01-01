import * as path from "node:path";
import { currentPlatform } from "../platform/currentPlatform";

// Main sets Electron's userData path after imports run. Resolve it only when a path is requested.
function dataPath(name: string) {
  return () => path.join(currentPlatform.get().dataDir, name);
}

export const settingsDir = dataPath("settings");
export const sessionsDir = dataPath("sessions");

/** Find in History's index of every session's text; safe to delete while Birdsong is closed. */
export const searchIndexPath = dataPath("search-index.db");

function settingsPath(name: string) {
  return () => path.join(settingsDir(), name);
}

/** Where Birdsong keeps one session's data, not the project folder its agent works in. */
export function sessionDir(sessionId: string): string {
  return path.join(sessionsDir(), sessionId);
}

function sessionPath(name: string) {
  return (sessionId: string) => path.join(sessionDir(sessionId), name);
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
export const subagentsDir = sessionPath("subagents");

export function subagentTranscriptPath(sessionId: string, subagentId: string): string {
  return path.join(subagentsDir(sessionId), `${subagentId.replace(/[^\w.-]/g, "_")}.jsonl`);
}

/** The session's file explorer tree and editor tabs. */
export const sessionExplorerPath = sessionPath("explorer.json");

export const ephemeralPath = dataPath("ephemeral.json");

/** Inworld API key, encrypted with safeStorage; never sent to the renderer. */
export const voiceKeyPath = dataPath("inworld-key.enc");

/** Explicit voice preferences stay on this Mac, outside portable settings. */
export const voicePreferencesPath = dataPath("voice-preferences.json");

/** The iOS app's control API bearer token; the name predates the separate local token and keeps pairings working. */
export const remoteTokenPath = dataPath("control-token.json");

/** Pairing links to other computers, which hold their tokens, encrypted with safeStorage. */
export const computersPath = dataPath("computers.enc");

/** The windows open when Birdsong last ran. */
export const openWindowsPath = dataPath("open-windows.json");

/** The certificate and private key phones on the local network connect with. */
export const lanCertificatePath = dataPath("lan-certificate.json");

/** APNs auth key (.p8), imported into app data and encrypted with safeStorage. */
export const apnsKeyEncPath = dataPath("apns-key.enc");

/** Firebase service account (JSON) for Android alerts, imported into app data and encrypted with safeStorage. */
export const fcmKeyEncPath = dataPath("fcm-key.enc");

/** Phones and tablets registered for a push when a turn finishes. */
export const pushDevicesPath = dataPath("push-devices.json");

/** Content-addressed images from tool results, shared by every session. */
export const imagesDir = dataPath("images");

/** Sandbox credentials (Agent 37, Daytona, Claude, GitHub). Keeps its original filename for saved keys. */
export const sandboxKeysPath = dataPath("agent37-keys.enc");
