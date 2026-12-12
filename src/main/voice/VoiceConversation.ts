import type { VoiceChat } from "./VoiceChat";

const HISTORY_LINES = 8;
/** Rough TTS pace, to guess when speech that outlives `response.done` ends. */
const CHARS_PER_SECOND = 14;

/** Who is talking and what triggered the current response, from realtime server events; puts what was said in the chat. */
export class VoiceConversation {
  /** Stop waiting for a response that never reports done. */
  static readonly STALE_RESPONSE_MS = 45_000;

  userSpeaking = false;
  /** What the response in flight answers: the user's speech, or a Birdsong notice. */
  trigger: "user" | "notice" = "user";
  /** Recent heard/said lines, replayed into a new call after a reconnect. */
  readonly history: string[] = [];
  private responseSince: number | null = null;
  private playbackSince: number | null = null;
  private speakingUntil = 0;
  private lastChange = Date.now();

  constructor(private readonly chat: VoiceChat) {}

  reset(): void {
    this.userSpeaking = false;
    this.trigger = "user";
    this.history.length = 0;
    this.responseSince = null;
    this.playbackSince = null;
    this.speakingUntil = 0;
    this.chat.close();
    this.touch();
  }

  touch(): void {
    this.lastChange = Date.now();
  }

  responseStarted(): void {
    this.responseSince = Date.now();
    this.touch();
  }

  get responding(): boolean {
    return this.responseSince !== null && Date.now() - this.responseSince < VoiceConversation.STALE_RESPONSE_MS;
  }

  /** Birdsong said something into the call; the response it triggers gets its own chat turn. */
  noticeSent(): void {
    this.trigger = "notice";
    this.responseStarted();
    this.chat.close();
  }

  responseEnded(): void {
    this.responseSince = null;
    this.touch();
  }

  /** The agent said `text`; its audio may keep playing after the response is done. */
  said(transcript: unknown): void {
    // A leading TTS direction is silent. Keep it out of chat, reconnect history and the playback estimate.
    const text = String(transcript ?? "").trim().replace(/^\[speak [^\]\r\n]+\]\s*/i, "");
    if (!text) return;
    this.remember(`You: ${text}`);
    this.speakingUntil = Math.max(this.speakingUntil, Date.now() + (text.length / CHARS_PER_SECOND) * 1000);
    this.chat.write("said", text);
  }

  /** Only accepted user turns enter chat and reconnect history. */
  heard(text: string): void {
    this.remember(`User: ${text}`);
    this.chat.write("heard", text);
  }

  /** A local notice, kept out of the history replayed on reconnect. */
  error(model: string, message: string): void {
    this.chat.write("error", `⚠️ Voice error (${model}) — ${message}\nTo change the model, open Settings → Voice and reconnect.`);
  }

  audioStarted(): void {
    this.playbackSince = Date.now();
    this.touch();
  }

  get playing(): boolean {
    return this.playbackSince !== null && Date.now() - this.playbackSince < VoiceConversation.STALE_RESPONSE_MS;
  }

  /** The server reported its audio finished playing. */
  audioStopped(): void {
    this.playbackSince = null;
    this.speakingUntil = 0;
    this.touch();
  }

  isQuiet(quietMs: number): boolean {
    const now = Date.now();
    return !this.userSpeaking && !this.responding && !this.playing && now >= this.speakingUntil && now - this.lastChange >= quietMs;
  }

  private remember(line: string): void {
    this.history.push(line);
    if (this.history.length > HISTORY_LINES) this.history.splice(0, this.history.length - HISTORY_LINES);
  }
}
