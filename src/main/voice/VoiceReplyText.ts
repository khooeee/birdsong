import { spokenText } from "./spokenText";
import type { VoiceChat } from "./VoiceChat";

type Reply = { transcript: string; audible: boolean; done: boolean; shown: string };

/** Enough for a late event from the previous reply, without keeping a whole call's replies. */
const RECENT_REPLIES = 4;

/** Streams each reply's words into the chat while its audio plays, instead of waiting for the whole reply. */
export class VoiceReplyText {
  private readonly replies = new Map<string, Reply>();

  constructor(private readonly chat: VoiceChat) {}

  reset(): void {
    this.replies.clear();
  }

  delta(responseId: string, delta: string): void {
    const reply = this.reply(responseId);
    if (reply.done) return;
    // Like input transcription, accept deltas that repeat the transcript so far as well as ones that extend it.
    reply.transcript = delta.startsWith(reply.transcript) ? delta : reply.transcript + delta;
    if (reply.audible) this.show(responseId, reply, spokenText(reply.transcript, true));
  }

  /** Text waits for its audio, so a reply cancelled before it plays never shows. */
  audible(responseId: string): void {
    const reply = this.reply(responseId);
    if (reply.audible || reply.done) return;
    reply.audible = true;
    this.show(responseId, reply, spokenText(reply.transcript, true));
  }

  /** The final transcript replaces what streamed, even when no audio was reported. Returns the spoken text. */
  done(responseId: string, transcript: string): string {
    const reply = this.reply(responseId);
    reply.done = true;
    const text = spokenText(transcript, false);
    this.show(responseId, reply, text);
    return text;
  }

  private show(responseId: string, reply: Reply, text: string): void {
    if (!text || text === reply.shown) return;
    reply.shown = text;
    this.chat.say(responseId, text);
  }

  /** Without an id, a reply can't be matched to later events, so it stands alone. */
  private reply(responseId: string): Reply {
    const existing = this.replies.get(responseId);
    if (existing) return existing;
    const reply = { transcript: "", audible: false, done: false, shown: "" };
    if (!responseId) return reply;
    this.replies.set(responseId, reply);
    if (this.replies.size > RECENT_REPLIES) this.replies.delete(this.replies.keys().next().value!);
    return reply;
  }
}
