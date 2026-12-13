/** Vocabulary for recognition. Preserve old personal notes locally when editing the list. */
export interface VoicePreferences {
  revision: string;
  memories: string[];
  vocabulary: string[];
}
