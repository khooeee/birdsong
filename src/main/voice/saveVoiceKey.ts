import type { VoiceAgent } from "./VoiceAgent";
import { voiceCatalog } from "./voiceCatalog";
import { voiceKeyStore } from "./voiceKeyStore";
import { voicePreviews } from "./voicePreviews";

/** Save the Inworld key, or remove it when empty. */
export async function saveVoiceKey(voice: VoiceAgent, key: string): Promise<void> {
  const value = key.trim();
  await voiceKeyStore.write(value);
  voiceCatalog.clear();
  voicePreviews.clear();
  // The mic hides without a key, so don't leave voice running unseen.
  if (!value) voice.stop();
}
