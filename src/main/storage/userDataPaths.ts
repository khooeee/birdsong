import { app } from "electron";
import * as path from "node:path";

function userDataDir(): string {
  return app.getPath("userData");
}

export function settingsDir(): string {
  return path.join(userDataDir(), "settings");
}

export function statePath(): string {
  return path.join(settingsDir(), "birdsong.json");
}

export function keybindingsPath(): string {
  return path.join(settingsDir(), "keybindings.json");
}

export function themePath(): string {
  return path.join(settingsDir(), "theme.json");
}

export function ephemeralPath(): string {
  return path.join(userDataDir(), "ephemeral.json");
}

/** Cron list shared by the in-app editor and scheduler; also editable by hand. */
export function cronsPath(): string {
  return path.join(settingsDir(), "crons.json");
}

/** Pending reminders; agents add them over MCP and the user may edit them by hand. */
export function remindersPath(): string {
  return path.join(settingsDir(), "reminders.json");
}

/** Custom MCP servers for every session, in the common `mcpServers` format; also editable by hand. */
export function mcpServersPath(): string {
  return path.join(settingsDir(), "mcp.json");
}

export function sessionsDir(): string {
  return path.join(userDataDir(), "sessions");
}

function sessionDir(sessionId: string): string {
  return path.join(sessionsDir(), sessionId);
}

export function sessionTranscriptPath(sessionId: string): string {
  return path.join(sessionDir(sessionId), "transcript.jsonl");
}

export function subagentsDir(sessionId: string): string {
  return path.join(sessionDir(sessionId), "subagents");
}

export function subagentTranscriptPath(sessionId: string, subagentId: string): string {
  return path.join(subagentsDir(sessionId), `${subagentId.replace(/[^\w.-]/g, "_")}.jsonl`);
}

export function sessionMetaPath(sessionId: string): string {
  return path.join(sessionDir(sessionId), "meta.json");
}

/** The session's file explorer tree and editor tabs. */
export function sessionExplorerPath(sessionId: string): string {
  return path.join(sessionDir(sessionId), "explorer.json");
}

/** Inworld API key, encrypted with safeStorage; never sent to the renderer. */
export function voiceKeyPath(): string {
  return path.join(userDataDir(), "inworld-key.enc");
}

/** The iOS app's control API bearer token; the name predates the separate local token and keeps pairings working. */
export function remoteTokenPath(): string {
  return path.join(userDataDir(), "control-token.json");
}

/** APNs auth key (.p8), imported into app data and encrypted with safeStorage. */
export function apnsKeyEncPath(): string {
  return path.join(userDataDir(), "apns-key.enc");
}

/** Firebase service account (JSON) for Android alerts, imported into app data and encrypted with safeStorage. */
export function fcmKeyEncPath(): string {
  return path.join(userDataDir(), "fcm-key.enc");
}

/** Phones and tablets registered for a push when a turn finishes. */
export function pushDevicesPath(): string {
  return path.join(userDataDir(), "push-devices.json");
}

export function voiceLogDir(): string {
  return path.join(userDataDir(), "voice");
}

/** Voice conversation log for one local day (`YYYY-MM-DD`). */
export function voiceLogPath(date: string): string {
  return path.join(voiceLogDir(), `${date}.jsonl`);
}

/** Content-addressed images from tool results, shared by every session. */
export function imagesDir(): string {
  return path.join(userDataDir(), "images");
}

