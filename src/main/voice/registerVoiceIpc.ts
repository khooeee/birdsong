import { ipcMain } from "electron";
import { isRecord } from "../../shared/isRecord";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { inworldCatalog } from "./inworldCatalog";
import { listInworldModels } from "./listInworldModels";
import { listInworldVoices } from "./listInworldVoices";
import type { VoiceAgent } from "./VoiceAgent";
import { voiceKeyStore } from "./voiceKeyStore";
import { voicePreviews } from "./voicePreviews";

/** Renderer ↔ main voice channels for controls, key, catalogs, samples, SDP exchange and connection state. */
export function registerVoiceIpc(voice: VoiceAgent): void {
  const models = inworldCatalog(listInworldModels);
  const voices = inworldCatalog(listInworldVoices);
  ipcMain.handle("voice:toggle", (_e, sessionId: unknown) => voice.toggle(typeof sessionId === "string" ? sessionId : ""));
  ipcMain.handle("voice:mic", (_e, sessionId: unknown, paused: unknown) => {
    if (typeof sessionId === "string" && typeof paused === "boolean") voice.setDesktopMicPaused(sessionId, paused);
  });
  ipcMain.handle("voice:status", () => voice.getStatus());
  ipcMain.handle("voice:preferences", () => voice.preferences.read());
  ipcMain.handle("voice:savePreferences", (_e, value: unknown) => voice.preferences.save(value));
  ipcMain.handle("voice:keyInfo", () => voiceKeyStore.info());
  ipcMain.handle("voice:setKey", async (_e, key: unknown) => {
    const value = typeof key === "string" ? key.trim() : "";
    await voiceKeyStore.write(value);
    models.clear();
    voices.clear();
    voicePreviews.clear();
    // The mic hides without a key, so don't leave voice running unseen.
    if (!value) voice.stop();
  });
  ipcMain.handle("voice:models", (_e, refresh: unknown) => models.list(refresh === true));
  ipcMain.handle("voice:voices", (_e, refresh: unknown) => voices.list(refresh === true));
  ipcMain.handle("voice:preview", (_e, voiceId: unknown) => voicePreviews.get(typeof voiceId === "string" ? voiceId : ""));
  ipcMain.handle("voice:answer", (_e, offer: unknown) => voice.answer(typeof offer === "string" ? offer : "", "desktop"));
  ipcMain.on("voice:connection", (_e, event: unknown) => {
    if (isRecord(event) && typeof event.type === "string") voice.handleConnection(event as VoiceConnectionEvent);
  });
  ipcMain.on("voice:direct:audio", (_e, pcm: unknown) => {
    if (pcm instanceof Uint8Array || pcm instanceof ArrayBuffer) voice.directAudio(pcm);
  });
}
