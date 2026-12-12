import type { VoiceStatus } from "../../shared/voiceStatus";
import { isRecord } from "../../shared/isRecord";
import { realtimeErrorMessage } from "./realtimeErrorMessage";
import { VoiceConversation } from "./VoiceConversation";
import { VoiceTurnTaking } from "./VoiceTurnTaking";

type Host = {
  send: (event: object) => void;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  resetIdle: () => void;
  micPaused: () => boolean;
  stopListening: () => void;
  pokeNotices: () => void;
  runTool: (event: Record<string, unknown>) => Promise<void>;
};

/** Route realtime server events into conversation state, activity and tools. */
export class VoiceServerEvents {
  private model = "";
  private reportedError: string | null = null;
  private waiting?: NodeJS.Timeout;
  private readonly turns: VoiceTurnTaking;

  constructor(private readonly conversation: VoiceConversation, private readonly host: Host) {
    this.turns = new VoiceTurnTaking(conversation, host.send, host.stopListening);
  }

  pauseInput(): void {
    this.turns.pauseInput();
    if (!this.conversation.responding && !this.conversation.playing) this.activity("idle");
  }

  /** The model in settings can change without changing the live call. */
  startCall(model: string): void {
    this.endCall();
    this.model = model;
  }

  endCall(): void {
    clearTimeout(this.waiting);
    this.turns.reset();
    this.reportedError = null;
  }

  handle(event: Record<string, unknown>): void {
    const c = this.conversation;
    const item = typeof event.item_id === "string" ? event.item_id : "";
    if (this.turns.ignoreInput(String(event.type), item, this.host.micPaused())) return;
    const response = isRecord(event.response) ? event.response : undefined;
    const responseId = String(response?.id ?? event.response_id ?? "");
    if (this.turns.wasInterrupted(responseId)) return;
    // A failed response.done often repeats the previous error or omits its details.
    const error = realtimeErrorMessage(event, this.reportedError);
    if (error && error !== this.reportedError) this.report(error);
    switch (event.type) {
      case "error":
        // A rejected response.create has no response id and will never get response.done.
        if (error && this.turns.responseEnded() && c.responding) this.activity("thinking");
        return;
      case "input_audio_buffer.speech_started":
        this.turns.input(item);
        return c.speechStarted();
      case "response.backchannel.audio.done":
        return c.backchannelPlayed();
      case "input_audio_buffer.speech_stopped":
      case "input_audio_buffer.cleared":
        c.userSpeaking = false;
        c.touch();
        return;
      case "input_audio_buffer.committed": {
        const input = this.turns.input(item);
        if (!input.done && !input.overlap && !c.playing && !c.responding) this.activity("thinking");
        return;
      }
      case "conversation.item.input_audio_transcription.delta":
        if (typeof event.delta === "string" && this.turns.partial(item, event.delta)) this.activity("idle");
        return;
      case "conversation.item.input_audio_transcription.completed": {
        const text = typeof event.transcript === "string" ? event.transcript.trim() : "";
        if (this.turns.complete(item, text)) {
          this.host.resetIdle();
          this.activity("thinking");
        } else if (!text && !c.playing && !c.responding) {
          this.activity("idle");
        }
        return;
      }
      case "response.created":
        this.turns.responseStarted(responseId);
        return this.activity("thinking");
      case "response.content_part.added":
        return this.activity("speaking");
      case "output_audio_buffer.started":
        this.turns.audioStarted(responseId);
        return this.activity(c.playing ? "speaking" : "thinking");
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":
        if (!this.turns.audioStopped(responseId)) return;
        if (!c.responding) this.activity("idle");
        this.host.pokeNotices();
        return;
      case "response.output_audio_transcript.done":
        clearTimeout(this.waiting);
        return c.said(event.transcript);
      case "response.done": {
        if (!this.turns.responseEnded(responseId)) return;
        if (c.responding) return this.activity("thinking");
        const completed = response?.status === "completed";
        this.activity(c.playing ? "speaking" : "idle", completed ? null : undefined);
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
