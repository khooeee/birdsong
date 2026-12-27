import { ipcMain, type BrowserWindow, type IpcMainEvent } from "electron";
import { isRecord } from "../../shared/isRecord";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import type { HostIpc } from "../ipc/HostIpc";
import { inworldCatalog } from "./inworldCatalog";
import { listInworldVoices } from "./listInworldVoices";
import type { VoiceAgent } from "./VoiceAgent";
import { voiceKeyStore } from "./voiceKeyStore";
import { voicePreviews } from "./voicePreviews";

/**
 * Renderer ↔ main voice channels for controls, key, voice catalog, samples and connection state. Connection events and
 * audio count only from `getWindow`, since messages from windows on other computers' sessions arrive here too. Windows
 * on other computers can change the voice settings and see whether there is a key, but not set it.
 */
export function registerVoiceIpc(ipc: HostIpc, voice: VoiceAgent, getWindow: () => BrowserWindow | null): void {
  const fromOwnWindow = ({ sender }: IpcMainEvent) => sender === getWindow()?.webContents;
  const voices = inworldCatalog(listInworldVoices);
  ipcMain.handle("voice:toggle", (_e, sessionId: unknown) => voice.toggle(typeof sessionId === "string" ? sessionId : ""));
  ipcMain.handle("voice:mic", (_e, sessionId: unknown, paused: unknown) => {
    if (typeof sessionId === "string" && typeof paused === "boolean") voice.setDesktopMicPaused(sessionId, paused);
  });
  ipcMain.handle("voice:status", () => voice.getStatus());
  ipc.handle("voice:preferences", () => voice.preferences.read());
  ipc.handle("voice:savePreferences", (_caller, value: unknown) => voice.preferences.save(value));
  ipc.handle("voice:keyInfo", () => voiceKeyStore.info());
  ipcMain.handle("voice:setKey", async (_e, key: unknown) => {
    const value = typeof key === "string" ? key.trim() : "";
    await voiceKeyStore.write(value);
    voices.clear();
    voicePreviews.clear();
    // The mic hides without a key, so don't leave voice running unseen.
    if (!value) voice.stop();
  });
  ipc.handle("voice:voices", (_caller, refresh: unknown) => voices.list(refresh === true));
  ipc.handle("voice:preview", (_caller, voiceId: unknown) => voicePreviews.get(typeof voiceId === "string" ? voiceId : ""));
  ipcMain.on("voice:connection", (e, event: unknown) => {
    if (fromOwnWindow(e) && isRecord(event) && typeof event.type === "string") voice.handleConnection(event as VoiceConnectionEvent);
  });
  ipcMain.on("voice:direct:audio", (e, pcm: unknown) => {
    if (fromOwnWindow(e) && (pcm instanceof Uint8Array || pcm instanceof ArrayBuffer)) voice.directAudio(pcm);
  });
}
