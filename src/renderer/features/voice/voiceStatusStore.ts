import type { VoiceStatus } from "../../../shared/voiceStatus";
import { voiceOff } from "../../../shared/voiceOff";
import { mainStatusStore } from "../startup/mainStatusStore";

/** Main's voice status for `useSyncExternalStore` (button, completion sound). */
export const voiceStatusStore = mainStatusStore<VoiceStatus>(
  voiceOff,
  (set) => window.birdsong.onVoiceStatus(set),
  () => window.birdsong.getVoiceStatus(),
);
