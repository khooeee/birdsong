import { ThinkingAloud } from "./ThinkingAloud";
import type { VoiceChat } from "./VoiceChat";
import { VoiceReplyText } from "./VoiceReplyText";

/** Rough TTS pace, to guess when speech that outlives `response.done` ends. */
const CHARS_PER_SECOND = 14;

/** Who is talking and what triggered the current response, from realtime server events; puts what was said in the chat. */
export class VoiceConversation {
  /** Stop waiting for a response that never reports done. */
  static readonly STALE_RESPONSE_MS = 45_000;

  userSpeaking = false;
  readonly thinkingAloud = new ThinkingAloud();
  readonly replyText: VoiceReplyText;
  /** A request for feedback ends a brainstorm without authorizing work. */
  trigger: "user" | "feedback" | "notice" = "notice";
  /** Only accepted speech from the current call can request a personal memory edit. */
  lastSpeech = "";
  /** Unique even if the user repeats a question. Any reply audio, including Inworld's filler, clears it. */
  unansweredTurn?: symbol;
  private heardBackchannel = false;
  private responseSince: number | null = null;
  private playbackSince: number | null = null;
  /** When the playing reply's audio should end; alignment timestamps make it exact, else it's an estimate. */
  private playbackUntil = 0;
  private playbackExact = false;
  private lastPlayed?: string;
  private waitingSince: number | null = null;
  private speakingUntil = 0;
  private lastChange = Date.now();

  constructor(readonly chat: VoiceChat) {
    this.replyText = new VoiceReplyText(chat);
  }

  reset(): void {
    this.userSpeaking = false;
    this.thinkingAloud.reset();
    this.trigger = "notice";
    this.lastSpeech = "";
    this.unansweredTurn = undefined;
    this.heardBackchannel = false;
    this.responseSince = null;
    this.playbackSince = null;
    this.playbackUntil = 0;
    this.playbackExact = false;
    this.lastPlayed = undefined;
    this.waitingSince = null;
    this.speakingUntil = 0;
    this.replyText.reset();
    this.chat.close();
    this.touch();
  }

  touch(): void {
    this.lastChange = Date.now();
  }

  responseStarted(): void {
    this.waitingSince = null;
    this.responseSince = Date.now();
    this.touch();
  }

  get responding(): boolean {
    return this.responseSince !== null && Date.now() - this.responseSince < VoiceConversation.STALE_RESPONSE_MS;
  }

  /** Birdsong said something into the call; the response it triggers gets its own chat turn. */
  noticeSent(): void {
    this.trigger = "notice";
    this.lastSpeech = "";
    this.unansweredTurn = undefined;
    this.responseStarted();
    this.chat.close();
  }

  responseEnded(): void {
    this.responseSince = null;
    this.touch();
  }

  /** The agent finished saying `transcript`; its audio may keep playing after the response is done. */
  said(transcript: unknown, responseId: string): boolean {
    const text = this.replyText.done(responseId, String(transcript ?? ""));
    if (!text) return false;
    this.unansweredTurn = undefined;
    // A late transcript must not restart the estimate for audio that already stopped.
    if (responseId !== this.lastPlayed) {
      // Anchor the estimate at playback start: audio plays in real time, so it ends about one
      // transcript-length after it began, not one transcript-length after the transcript arrived.
      const estimate = (this.playbackSince ?? Date.now()) + (text.length / CHARS_PER_SECOND) * 1000;
      if (this.playbackExact) {
        this.speakingUntil = Math.max(this.speakingUntil, this.playbackUntil);
      } else {
        if (this.playbackSince !== null) this.playbackUntil = Math.min(this.playbackUntil, estimate);
        this.speakingUntil = Math.max(this.speakingUntil, estimate);
      }
    }
    return true;
  }

  speechStarted(): void {
    this.userSpeaking = true;
    this.thinkingAloud.setSpeaking(true);
    this.heardBackchannel = false;
    this.touch();
  }

  speechStopped(waitingForTranscript: boolean): void {
    this.userSpeaking = false;
    this.thinkingAloud.setSpeaking(false);
    this.waiting(waitingForTranscript);
    this.touch();
  }

  /** A listening cue can play before the user's transcript arrives. */
  backchannelPlayed(): void {
    this.heardBackchannel = true;
    this.unansweredTurn = undefined;
  }

  /** Only accepted user turns enter chat and reconnect history. */
  heard(text: string): void {
    this.lastSpeech = text;
    this.unansweredTurn = this.heardBackchannel ? undefined : Symbol();
    this.chat.write("heard", text);
  }

  /** A local notice, kept out of the history replayed on reconnect. */
  error(model: string, message: string): void {
    this.chat.write("error", `⚠️ Voice error (${model}) — ${message}\nTo change the model, open Settings → Voice and reconnect.`);
  }

  audioStarted(): void {
    this.unansweredTurn = undefined;
    this.lastPlayed = undefined;
    this.playbackSince = Date.now();
    this.playbackUntil = this.playbackSince + VoiceConversation.STALE_RESPONSE_MS;
    this.playbackExact = false;
    this.touch();
  }

  /** An alignment chunk reports the synthesized audio's length so far, relative to its start. */
  playbackProgress(seconds: number): void {
    if (this.playbackSince === null || seconds <= 0) return;
    this.playbackExact = true;
    this.playbackUntil = Math.max(this.playbackUntil, this.playbackSince + seconds * 1000);
    this.touch();
  }

  /** Absolute time the playing reply's audio should end, or null when nothing plays. */
  get playbackEnd(): number | null {
    return this.playbackSince === null ? null : this.playbackUntil;
  }

  get playing(): boolean {
    return this.playbackSince !== null && Date.now() < this.playbackUntil;
  }

  /** The server reported its audio finished playing. */
  audioStopped(responseId?: string): void {
    this.playbackSince = null;
    this.playbackUntil = 0;
    this.playbackExact = false;
    this.lastPlayed = responseId;
    this.speakingUntil = 0;
    this.touch();
  }

  /** The gap before a transcript or an automatic tool continuation still belongs to the caller. */
  waiting(waiting: boolean): void {
    this.waitingSince = waiting ? Date.now() : null;
  }

  isQuiet(quietMs: number): boolean {
    if (this.thinkingAloud.active) return false;
    const now = Date.now();
    if (this.waitingSince !== null && now - this.waitingSince < VoiceConversation.STALE_RESPONSE_MS) return false;
    return !this.userSpeaking && !this.responding && !this.playing && now >= this.speakingUntil && now - this.lastChange >= quietMs;
  }
}
