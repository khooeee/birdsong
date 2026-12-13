import type { VoiceStatus } from "../../shared/voiceStatus";
import { isRecord } from "../../shared/isRecord";
import { realtimeErrorMessage } from "./realtimeErrorMessage";
import { VoiceConversation } from "./VoiceConversation";
import type { VoiceNotices } from "./VoiceNotices";
import { VoiceTurnTaking } from "./VoiceTurnTaking";

type Host = {
  send: (event: object) => void;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  resetIdle: () => void;
  micPaused: () => boolean;
  stopListening: () => void;
  notices: VoiceNotices;
  runTool: (event: Record<string, unknown>) => Promise<void>;
};

/** Route realtime server events into conversation state, activity and tools. */
export class VoiceServerEvents {
  private model = "";
  private reportedError: string | null = null;
  private waiting?: NodeJS.Timeout;
  private readonly turns: VoiceTurnTaking;

  constructor(private readonly conversation: VoiceConversation, private readonly host: Host) {
    this.turns = new VoiceTurnTaking(
      conversation,
      host.send,
      host.stopListening,
      (id, state) => host.notices.playback(id, state),
      () => {
        if (!conversation.responding) this.activity("idle");
        host.notices.poke();
      },
    );
  }

  pauseInput(): void {
    this.turns.pauseInput();
    this.conversation.waiting(false);
    this.host.notices.poke();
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
    this.host.notices.reconnect();
    this.reportedError = null;
  }

  handle(event: Record<string, unknown>): void {
    const c = this.conversation;
    const { notices } = this.host;
    const item = typeof event.item_id === "string" ? event.item_id : "";
    if (this.turns.ignoreInput(String(event.type), item, this.host.micPaused())) return;
    const response = isRecord(event.response) ? event.response : undefined;
    const responseId = String(response?.id ?? event.response_id ?? "");
    // WebRTC playback can start after we cancel generation. Let audioStarted clear that buffer.
    const latePlayback = event.type === "output_audio_buffer.started" && c.thinkingAloud.active;
    if (this.turns.wasInterrupted(responseId) && !latePlayback) return;
    // A failed response.done often repeats the previous error or omits its details.
    const error = realtimeErrorMessage(event, this.reportedError);
    if (error && error !== this.reportedError) this.report(error);
    switch (event.type) {
      case "error":
        // A rejected response.create has no response id and will never get response.done.
        if (error && this.turns.responseEnded()) {
          c.waiting(false);
          notices.rejected();
          if (c.responding) this.activity("thinking");
        }
        return;
      case "input_audio_buffer.speech_started":
        this.turns.input(item);
        return c.speechStarted();
      case "response.backchannel.audio.done":
        return c.backchannelPlayed();
      case "input_audio_buffer.speech_stopped":
      case "input_audio_buffer.cleared":
        c.speechStopped(event.type === "input_audio_buffer.speech_stopped" && !this.turns.input(item).done);
        notices.poke();
        return;
      case "input_audio_buffer.committed": {
        const input = this.turns.input(item);
        if (input.done) return;
        c.waiting(true);
        if (!input.overlap && !c.playing && !c.responding && !c.thinkingAloud.active) this.activity("thinking");
        return;
      }
      case "conversation.item.input_audio_transcription.delta":
        if (typeof event.delta === "string" && this.turns.partial(item, event.delta)) this.activity("idle");
        return;
      case "conversation.item.input_audio_transcription.failed":
        c.waiting(false);
        notices.poke();
        return;
      case "conversation.item.input_audio_transcription.completed": {
        c.waiting(false);
        const text = typeof event.transcript === "string" ? event.transcript.trim() : "";
        const next = this.turns.complete(item, text);
        if (next !== "ignored") {
          notices.userTurn();
          this.host.resetIdle();
          this.activity(next === "listen" ? "idle" : "thinking");
        } else {
          if (!text && !c.playing && !c.responding) this.activity("idle");
          notices.poke();
        }
        return;
      }
      case "response.created":
        notices.responseStarted(responseId, isRecord(response?.metadata) ? response.metadata.birdsongResult : undefined);
        this.turns.responseStarted(responseId);
        return this.activity(c.responding ? "thinking" : "idle");
      case "response.content_part.added":
        return this.activity("speaking");
      case "output_audio_buffer.started":
        this.turns.audioStarted(responseId);
        return this.activity(c.playing ? "speaking" : c.responding ? "thinking" : "idle");
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":
        if (!this.turns.audioStopped(responseId, event.type === "output_audio_buffer.cleared")) return;
        if (!c.responding) this.activity("idle");
        notices.poke();
        return;
      case "response.output_audio_transcript.delta":
        if (typeof event.delta === "string") {
          c.replyText.delta(responseId, event.delta);
          // WebRTC calls get no output_audio_buffer events, so a transcript delta is the first sign this
          // reply's audio is playing. Events from cancelled replies are dropped before reaching here.
          c.replyText.audible(responseId);
        }
        return;
      case "response.output_audio_transcript.done":
        clearTimeout(this.waiting);
        if (c.said(event.transcript, responseId)) notices.said(responseId);
        this.turns.syncPlaybackEnd();
        return;
      case "response.output_audio.delta":
        // WebRTC calls get no output_audio_buffer events; alignment chunks are the playback signal.
        if (this.turns.audioChunk(responseId, audioEndSeconds(event.timestamp_info))) {
          return this.activity(c.playing ? "speaking" : c.responding ? "thinking" : "idle");
        }
        return;
      case "response.done": {
        const completed = response?.status === "completed";
        notices.responseEnded(responseId, completed);
        if (!this.turns.responseEnded(responseId)) return;
        if (c.responding) return this.activity("thinking");
        this.activity(c.playing ? "speaking" : "idle", completed ? null : undefined);
        this.reportedError = null;
        notices.poke();
        return;
      }
      case "response.function_call_arguments.done":
        if (c.thinkingAloud.active) return;
        clearTimeout(this.waiting);
        c.waiting(true);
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

/** The largest word or character end time in an alignment payload, in seconds; 0 when absent. */
function audioEndSeconds(info: unknown): number {
  if (!isRecord(info)) return 0;
  const word = isRecord(info.word_alignment) ? info.word_alignment : undefined;
  const char = isRecord(info.character_alignment) ? info.character_alignment : undefined;
  const ends = word?.word_end_time_seconds ?? char?.character_end_time_seconds;
  if (!Array.isArray(ends)) return 0;
  let max = 0;
  for (const end of ends) if (typeof end === "number" && end > max) max = end;
  return max;
}
