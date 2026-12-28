import type { HostIpc } from "../ipc/HostIpc";
import type { VoiceAgent } from "./VoiceAgent";
import { voiceCatalog } from "./voiceCatalog";
import { voiceKeyStore } from "./voiceKeyStore";
import { voicePreviews } from "./voicePreviews";

/** Voice settings, voices and samples. Windows on other computers can also see whether there is a key, but not set it. */
export function registerVoiceIpc(ipc: HostIpc, voice: VoiceAgent): void {
  ipc.handle("voice:preferences", () => voice.preferences.read());
  ipc.handle("voice:savePreferences", (_caller, value: unknown) => voice.preferences.save(value));
  ipc.handle("voice:keyInfo", () => voiceKeyStore.info());
  ipc.handle("voice:voices", (_caller, refresh: unknown) => voiceCatalog.list(refresh === true));
  ipc.handle("voice:preview", (_caller, voiceId: unknown) => voicePreviews.get(typeof voiceId === "string" ? voiceId : ""));
}
