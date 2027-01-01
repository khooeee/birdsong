import type { BirdsongSubscription as Subscription } from "./birdsongSubscription";
import type { InworldVoice } from "./inworldVoice";
import type { SecretKeyInfo } from "./secretKeyInfo";
import type { VoiceConnectionEvent } from "./voiceConnectionEvent";
import type { VoicePreferences } from "./voicePreferences";
import type { VoiceStatus } from "./voiceStatus";

/** The page's side of desktop voice and its settings. */
export interface VoiceApi {
  /** A session's mic: start voice for that session (moving it from any other), or stop it there. */
  toggleVoice: (sessionId: string) => Promise<void>;
  setVoiceMicPaused: (sessionId: string, paused: boolean) => Promise<void>;
  getVoiceStatus: () => Promise<VoiceStatus>;
  getVoicePreferences: () => Promise<VoicePreferences>;
  saveVoicePreferences: (preferences: VoicePreferences) => Promise<VoicePreferences>;
  getVoiceKeyInfo: () => Promise<SecretKeyInfo>;
  /** Save the Inworld API key (encrypted in main); empty removes it. */
  setVoiceKey: (key: string) => Promise<void>;
  /** Voices the saved key's Inworld workspace can use, cached in main until `refresh` or a new key. */
  listVoices: (refresh?: boolean) => Promise<InworldVoice[]>;
  /** Inworld's MP3 sample of a voice, cached in main. */
  getVoicePreview: (voiceId: string) => Promise<Uint8Array>;
  voiceConnection: (event: VoiceConnectionEvent) => void;
  /** Stream one PCM16 16 kHz mono mic chunk to main's speech-to-text while desktop voice is on. */
  voiceDirectAudio: (pcm: ArrayBuffer) => void;
  onVoiceCommand: Subscription<"voice:command">;
  onVoiceStatus: Subscription<"voice:status">;
  onVoiceDirectPlay: Subscription<"voice:direct:play">;
}
