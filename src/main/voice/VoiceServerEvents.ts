import type { VoiceStatus } from "../../shared/voiceStatus";
import { isRecord } from "../../shared/isRecord";
import { realtimeErrorMessage } from "./realtimeErrorMessage";
import { VoiceConversation } from "./VoiceConversation";

type Host = {
  setStatus: (patch: Partial<VoiceStatus>) => void;
  resetIdle: () => void;
  pokeNotices: () => void;
  runTool: (event: Record<string, unknown>) => Promise<void>;
};

/** Route realtime server events into conversation state, activity and tools. */
export class VoiceServerEvents {
  private model = "";
  private reportedError: string | null = null;
  private waiting?: NodeJS.Timeout;

  constructor(private readonly conversation: VoiceConversation, private readonly host: Host) {}

  /** The model in settings can change without changing the live call. */
  startCall(model: string): void {
    this.endCall();
    this.model = model;
  }

  endCall(): void {
    clearTimeout(this.waiting);
    this.reportedError = null;
  }

  handle(event: Record<string, unknown>): void {
    const c = this.conversation;
    // A failed response.done often repeats the previous error or omits its details.
    const error = realtimeErrorMessage(event, this.reportedError);
    if (error && error !== this.reportedError) this.report(error);
    switch (event.type) {
      case "input_audio_buffer.speech_started":
        // Speech cancels any notice response, so what follows is the user's.
        clearTimeout(this.waiting);
        c.userSpeaking = true;
        c.trigger = "user";
        c.touch();
        return;
      case "input_audio_buffer.speech_stopped":
        c.userSpeaking = false;
        c.touch();
        return;
      case "input_audio_buffer.committed":
        c.trigger = "user";
        return this.activity("thinking");
      case "conversation.item.input_audio_transcription.completed":
        if (c.heard(event.transcript)) this.host.resetIdle();
        return;
      case "response.created":
        c.responseStarted();
        return this.activity("thinking");
      case "response.content_part.added":
      case "output_audio_buffer.started":
        return this.activity("speaking");
      case "output_audio_buffer.stopped":
        c.audioStopped();
        this.activity("idle");
        this.host.pokeNotices();
        return;
      case "response.output_audio_transcript.done":
        clearTimeout(this.waiting);
        return c.said(event.transcript);
      case "response.done": {
        c.responseEnded();
        const completed = isRecord(event.response) && event.response.status === "completed";
        this.activity("idle", completed ? null : undefined);
        this.reportedError = null;
        this.host.pokeNotices();
        return;
      }
      case "response.function_call_arguments.done":
        clearTimeout(this.waiting);
        void this.host.runTool(event);
        return;
    }
  }

  private activity(activity: VoiceStatus["activity"], error?: string | null): void {
    clearTimeout(this.waiting);
    if (activity === "thinking") {
      // A committed utterance can stall without an error or a response.done.
      this.reportedError = null;
      this.waiting = setTimeout(() => this.report("Inworld did not respond in time."), VoiceConversation.STALE_RESPONSE_MS);
    }
    this.host.setStatus(error === undefined ? { activity } : { activity, error });
  }

  private report(error: string): void {
    this.reportedError = error;
    this.conversation.error(this.model, error);
    this.activity("idle", error);
  }
}
