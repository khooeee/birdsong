import { ipcMain, type BrowserWindow, type IpcMainEvent } from "electron";
import { isRecord } from "../../shared/isRecord";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { saveVoiceKey } from "./saveVoiceKey";
import type { VoiceAgent } from "./VoiceAgent";

/**
 * This computer's own voice: controls, key, connection state and audio. Connection events and audio count only from
 * `getWindow`, since messages from windows on other computers' sessions arrive here too.
 */
export function registerVoiceWindowIpc(voice: VoiceAgent, getWindow: () => BrowserWindow | null): void {
  const fromOwnWindow = ({ sender }: IpcMainEvent) => sender === getWindow()?.webContents;
  ipcMain.handle("voice:toggle", (_e, sessionId: unknown) => voice.toggle(typeof sessionId === "string" ? sessionId : ""));
  ipcMain.handle("voice:mic", (_e, sessionId: unknown, paused: unknown) => {
    if (typeof sessionId === "string" && typeof paused === "boolean") voice.setDesktopMicPaused(sessionId, paused);
  });
  ipcMain.handle("voice:status", () => voice.getStatus());
  ipcMain.handle("voice:setKey", (_e, key: unknown) => saveVoiceKey(voice, typeof key === "string" ? key : ""));
  ipcMain.on("voice:connection", (e, event: unknown) => {
    if (fromOwnWindow(e) && isRecord(event) && typeof event.type === "string") voice.handleConnection(event as VoiceConnectionEvent);
  });
  ipcMain.on("voice:direct:audio", (e, pcm: unknown) => {
    if (fromOwnWindow(e) && (pcm instanceof Uint8Array || pcm instanceof ArrayBuffer)) voice.directAudio(pcm);
  });
}
