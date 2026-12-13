/** One voice from the Inworld workspace's catalog: a system voice or one the workspace cloned or designed. */
export interface InworldVoice {
  /** Shared by voice previews and speech synthesis. */
  voiceId: string;
  displayName: string;
  description: string;
  /** `male`, `female`, `neutral`, or empty. */
  gender: string;
  /** `young`, `middle_aged`, `elderly`, or empty. */
  ageGroup: string;
  tags: string[];
  /** BCP-47, e.g. `en-US`; empty when Inworld omits it. */
  languageCode: string;
  /** `SYSTEM` for Inworld's voices; anything else is the workspace's own. */
  source: string;
}
