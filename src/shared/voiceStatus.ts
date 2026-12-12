/** The waveform shows the call and its activity. The mic controls only the outgoing audio. */
export interface VoiceStatus {
  /** "listening" means the call is open, even when the mic is paused. */
  state: "off" | "connecting" | "listening";
  /** Retained across reconnects, independent of playback and announcements. */
  micPaused: boolean;
  /** What the voice agent is doing while connected. */
  activity: "idle" | "thinking" | "speaking";
  /** Last connection or realtime failure; cleared on a new connection or a successful reply. */
  error: string | null;
  /** Where the mic and speaker are: this window or the mobile app that started voice. */
  peer: "desktop" | "phone";
  /** The session voice belongs to (kept after it stops, so its mic can show the last error). */
  sessionId: string | null;
  /** That session's title, so the other sessions' mics can say where voice is. */
  sessionTitle: string | null;
}
