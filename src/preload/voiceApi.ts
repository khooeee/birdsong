import { ipcRenderer } from "electron";
import type { VoiceApi } from "../shared/voiceApi";
import { invoke } from "./invoke";
import { subscribe } from "./subscribe";

export const voiceApi: VoiceApi = {
  toggleVoice: (sessionId) => invoke("voice:toggle", sessionId),
  setVoiceMicPaused: (sessionId, paused) => invoke("voice:mic", sessionId, paused),
  getVoiceStatus: () => invoke("voice:status"),
  getVoicePreferences: () => invoke("voice:preferences"),
  saveVoicePreferences: (preferences) => invoke("voice:savePreferences", preferences),
  getVoiceKeyInfo: () => invoke("voice:keyInfo"),
  setVoiceKey: (key) => invoke("voice:setKey", key),
  listVoices: (refresh) => invoke("voice:voices", refresh),
  getVoicePreview: (voiceId) => invoke("voice:preview", voiceId),
  voiceConnection: (event) => ipcRenderer.send("voice:connection", event),
  voiceDirectAudio: (pcm) => ipcRenderer.send("voice:direct:audio", pcm),
  onVoiceCommand: (cb) => subscribe("voice:command", cb),
  onVoiceStatus: (cb) => subscribe("voice:status", cb),
  onVoiceDirectPlay: (cb) => subscribe("voice:direct:play", cb),
};
