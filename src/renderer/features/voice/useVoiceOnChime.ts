import { useEffect } from "react";
import type { VoiceStatus } from "../../../shared/voiceStatus";
import { playVoiceOnChime } from "./playVoiceOnChime";
import { voiceStatusStore } from "./voiceStatusStore";

/**
 * Chime when voice goes from off to listening (reconnects stay quiet), only while this Mac holds the mic: a phone
 * that starts voice chimes itself.
 */
export function useVoiceOnChime(): void {
  useEffect(() => {
    let settled: VoiceStatus["state"] = voiceStatusStore.getSnapshot().state;
    return voiceStatusStore.subscribe(() => {
      const { state, peer } = voiceStatusStore.getSnapshot();
      if (state === "connecting") return;
      if (state === "listening" && settled === "off" && peer === "desktop") playVoiceOnChime();
      settled = state;
    });
  }, []);
}
