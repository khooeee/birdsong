import type { VoiceConversation } from "./VoiceConversation";

// Match the entire utterance. "Yeah, wait", questions, and explicit "yes" or "no" remain real turns.
const LISTENING_CUE = /^(?:m+h?m+|u+h+huh+|yeah|yep|right|ok(?:ay)?)$/i;

function words(text: string): string {
  return text.replace(/[\s.,!…‐‑–—-]/gu, "");
}

type Input = { overlap: boolean; partial: string; done: boolean; discarded?: boolean };
type Reply = "user" | "feedback";

/** Use the caller's words to decide when to yield and when to start the next reply. */
export class VoiceTurnTaking {
  private readonly inputs = new Map<string, Input>();
  private generating?: string;
  private latestResponse?: string;
  private playing?: string;
  private interrupted?: string;
  private pending?: Reply;
  private playbackTimer?: NodeJS.Timeout;

  constructor(
    private readonly conversation: VoiceConversation,
    private readonly send: (event: object) => void,
    private readonly stopListening: () => void,
    private readonly playback: (id: string, state: "started" | "stopped" | "cleared") => void,
    private readonly playbackEnded: () => void,
  ) {}

  /** Discard unfinished speech even if its transcript arrives just after the mic is re-enabled. */
  pauseInput(): void {
    this.inputs.delete(""); // An unkeyed event cannot be matched to a later transcript.
    for (const input of this.inputs.values()) {
      if (!input.done) input.discarded = true;
    }
    this.pending = undefined;
    this.conversation.thinkingAloud.reset();
    this.conversation.userSpeaking = false;
    this.send({ type: "input_audio_buffer.clear" });
  }

  /** Audio and sideband events can still be in flight when the device disables its track. */
  ignoreInput(type: string, id: string, paused: boolean): boolean {
    if (!type.startsWith("input_audio_buffer.") && !type.startsWith("conversation.item.input_audio_transcription.")) return false;
    if (!paused && !this.inputs.get(id)?.discarded) return false;
    if (!id) return true;
    const input = this.input(id);
    input.discarded = true;
    if (!input.done && type === "conversation.item.input_audio_transcription.completed") {
      this.send({ type: "conversation.item.delete", item_id: id });
      input.done = true;
    }
    return true;
  }

  reset(): void {
    clearTimeout(this.playbackTimer);
    this.playbackTimer = undefined;
    this.inputs.clear();
    this.pending = undefined;
    this.latestResponse = this.generating = this.playing = this.interrupted = undefined;
    this.conversation.thinkingAloud.reset();
    this.conversation.userSpeaking = false;
    this.conversation.responseEnded();
    this.conversation.audioStopped();
  }

  responseStarted(id: string): void {
    this.latestResponse = this.generating = id;
    this.conversation.responseStarted();
    // A prior request can get its id only after the caller asks us to wait.
    if (this.conversation.thinkingAloud.active) this.cancelGeneration();
  }

  /** A request can fail before the server assigns a response id. */
  responseEnded(id?: string): boolean {
    if (this.generating && this.generating !== id) return false;
    this.generating = undefined;
    this.conversation.responseEnded();
    if (this.pending) this.respond(this.pending);
    return true;
  }

  audioStarted(id: string): void {
    this.playing = id || this.latestResponse;
    this.conversation.audioStarted();
    if (this.playing) this.playback(this.playing, "started");
    if (this.pending || this.conversation.thinkingAloud.active) {
      this.interrupt();
      if (this.pending) this.respond(this.pending);
    }
    // An interrupted reply has already stopped playing.
    if (this.playing) this.conversation.replyText.audible(this.playing);
  }

  /**
   * An audio alignment chunk: the first one for a response means its playback started, and each one's
   * timestamp extends the estimated end. WebRTC calls get no output_audio_buffer events, so this is the
   * playback signal.
   */
  audioChunk(id: string, endSeconds: number): boolean {
    if (!id) return false;
    const started = this.playing !== id;
    if (started) this.audioStarted(id);
    this.conversation.playbackProgress(endSeconds);
    this.schedulePlaybackEnd();
    return started;
  }

  /** The final transcript can tighten the playback estimate when no alignment arrived. */
  syncPlaybackEnd(): void {
    if (this.playing) this.schedulePlaybackEnd();
  }

  /** WebRTC buffer events may omit the response id. Use the id captured when playback began. */
  audioStopped(id: string | undefined, cleared: boolean): boolean {
    clearTimeout(this.playbackTimer);
    this.playbackTimer = undefined;
    if (id && this.playing && id !== this.playing) return false;
    const stopped = id || this.playing;
    this.playing = undefined;
    this.conversation.audioStopped(stopped);
    if (stopped) this.playback(stopped, cleared ? "cleared" : "stopped");
    return true;
  }

  wasInterrupted(id: string): boolean {
    return !!id && id === this.interrupted;
  }

  /** Remember overlap at speech onset, even if playback ends before the transcript arrives. */
  input(id: string): Input {
    const existing = this.inputs.get(id);
    if (existing && (id !== "" || !existing.done)) return existing;
    const turn = { overlap: this.conversation.playing, partial: "", done: false };
    this.inputs.set(id, turn);
    // Keep recent item ids for late or duplicate events without keeping a whole call's transcripts.
    if (this.inputs.size > 8) this.inputs.delete(this.inputs.keys().next().value!);
    return turn;
  }

  partial(id: string, delta: string): boolean {
    if (!this.conversation.playing) return false;
    const input = this.input(id);
    if (input.done) return false;
    input.partial = delta.startsWith(input.partial) ? delta : input.partial + delta;
    const text = input.partial.trim();
    const normalized = words(text);
    // Wait out ambiguous fragments like "uh-" and "ye". Yield early to a clear interruption.
    if (LISTENING_CUE.test(normalized)) return false;
    if (normalized.length < 6 && !/^(?:stop|wait|pause|no|hold on)\b/i.test(text)) return false;
    this.interrupt();
    return true;
  }

  /** Only a completed, substantive utterance starts a response. Tools and notices have their own continuations. */
  complete(id: string, transcript: string): "ignored" | "listen" | "respond" {
    const input = this.input(id);
    if (input.done) return "ignored";
    input.done = true;
    input.partial = "";
    if (!transcript) return "ignored";
    if (input.overlap && LISTENING_CUE.test(words(transcript))) {
      // Don't leave an incidental "yeah" in the model's history as a possible approval.
      if (id) this.send({ type: "conversation.item.delete", item_id: id });
      return "ignored";
    }
    this.interrupt();
    this.conversation.heard(transcript);
    // Handle the standalone command immediately. Leave longer requests and other languages to the tool.
    if (/^(?:stop|pause) listening[.?!…]*$/i.test(transcript)) {
      // The command is already handled. Don't give the model an unanswered request after resume.
      if (id) this.send({ type: "conversation.item.delete", item_id: id });
      this.stopListening();
      return "ignored";
    }
    const next = this.conversation.thinkingAloud.hear(transcript);
    if (next === "listen") {
      this.pending = undefined;
      this.cancelGeneration();
      return "listen";
    }
    this.respond(next);
    return "respond";
  }

  private respond(trigger: Reply): void {
    // If the user adds a thought while we're still thinking, wait for that response to play or finish.
    // Keep its trigger intact so a notice can't acquire permission to act on the session.
    this.pending = this.conversation.responding ? trigger : undefined;
    if (this.pending) return;
    this.conversation.trigger = trigger;
    this.conversation.responseStarted();
    const response = trigger === "feedback" ? { tool_choice: "none" } : undefined;
    this.send({ type: "response.create", response });
  }

  private cancelGeneration(): void {
    if (!this.generating) return;
    this.interrupted = this.generating;
    this.send({ type: "response.cancel", response_id: this.generating });
    // Release a coding update cancelled before playback so it can be announced at the next break.
    if (this.generating !== this.playing) this.playback(this.generating, "cleared");
    this.generating = undefined;
    this.conversation.responseEnded();
  }

  /** Fire playback's end when the estimate says the audio should be done, so notices and quiet checks see it. */
  private schedulePlaybackEnd(): void {
    const end = this.conversation.playbackEnd;
    if (end === null) return;
    clearTimeout(this.playbackTimer);
    this.playbackTimer = setTimeout(() => this.audioPlaybackEnded(), Math.max(0, end - Date.now()));
  }

  private audioPlaybackEnded(): void {
    this.playbackTimer = undefined;
    if (this.playing) this.audioStopped(this.playing, false);
    this.playbackEnded();
  }

  private interrupt(): void {
    if (!this.conversation.playing) return;
    // WebRTC can still have buffered audio after generation has finished.
    this.interrupted = this.playing;
    if (this.playing === this.generating) this.cancelGeneration();
    this.send({ type: "output_audio_buffer.clear" });
    this.audioStopped(this.interrupted, true);
  }
}
