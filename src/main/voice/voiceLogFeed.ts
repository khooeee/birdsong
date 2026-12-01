import { listenerSet } from "../../shared/listenerSet";
import type { VoiceLogEntry } from "../../shared/voiceLogEntry";

/** Voice log entries as they are written, for the renderer's live Voice Log view. */
export const voiceLogFeed = listenerSet<[entry: VoiceLogEntry]>();
