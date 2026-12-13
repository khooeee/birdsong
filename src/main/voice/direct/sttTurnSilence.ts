import type { VoiceTurnDetection } from "../../../shared/voiceTurnDetection";

export type SttTurnSilence = {
  minEndOfTurnSilenceWhenConfident: number;
  maxTurnSilence: number;
};

/** Inworld `inworldSttV1Config` silence thresholds per pause setting; undefined keeps the server defaults. */
export function sttTurnSilence(mode: VoiceTurnDetection): SttTurnSilence | undefined {
  switch (mode) {
    case "relaxed":
      return { minEndOfTurnSilenceWhenConfident: 500, maxTurnSilence: 1200 };
    case "patient":
      return { minEndOfTurnSilenceWhenConfident: 800, maxTurnSilence: 2000 };
    default:
      return undefined;
  }
}
