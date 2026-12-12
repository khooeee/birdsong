import type { Session } from "../../shared/session";
import type { SessionManager } from "../sessions/SessionManager";
import { sessionVoiceMemoryPath } from "../storage/userDataPaths";
import type { CurrentVoiceCall } from "./CurrentVoiceCall";
import type { VoicePreferencesStore } from "./memory/VoicePreferencesStore";
import { VoiceRecap } from "./memory/VoiceRecap";
import { voiceHistory } from "./memory/voiceHistory";
import { voiceVocabulary } from "./memory/voiceVocabulary";
import type { VoiceConversation } from "./VoiceConversation";
import { voiceInstructionsUpdate } from "./voiceInstructionsUpdate";
import { voiceNoticeText } from "./voiceNoticeText";
import { VoiceNotices } from "./VoiceNotices";
import { voiceOutputUpdate } from "./voiceOutputUpdate";
import type { VoiceServerEvents } from "./VoiceServerEvents";
import { voiceSessionConfig } from "./voiceSessionConfig";
import { voiceUserMessage } from "./voiceUserMessage";

/** Configure a call before the peer gets its answer, then handle memory, notices and live settings. */
export class VoiceCallMessages {
  private recap?: { id: string; store: VoiceRecap };

  constructor(
    private readonly call: CurrentVoiceCall,
    private readonly conversation: VoiceConversation,
    private readonly sessions: SessionManager,
    private readonly preferences: VoicePreferencesStore,
  ) {}

  async connect(key: string, offer: string, session: Session, events: VoiceServerEvents): Promise<string> {
    const id = session.id;
    if (this.recap?.id !== id) this.recap = { id, store: new VoiceRecap(sessionVoiceMemoryPath(id)) };
    // Local reads run alongside SDP exchange. Memory failure must never prevent a call.
    const opening = this.call.open(key, offer);
    const call = this.call.current;
    const [answer, recap, recent, personal] = await Promise.all([
      opening,
      this.recap.store.load(),
      this.conversation.chat.transcript(id).then((turns) => voiceHistory(turns)).catch(() => []),
      this.preferences.read().catch(() => undefined),
    ]);
    if (!call || call !== this.call.current) throw new Error("Voice is not connecting.");
    const prompts = voiceVocabulary(session, personal?.vocabulary ?? [], recent);
    const config = voiceSessionConfig(this.sessions.getSettings(), session, prompts);
    events.startCall(config.session.model);
    call.send(config);
    const { memories = [], vocabulary = [] } = personal ?? {};
    if (recap || recent.length || memories.length || vocabulary.length) {
      const text = voiceNoticeText.memory({ recap, recent, memories, vocabulary });
      call.send(voiceUserMessage(`${VoiceNotices.HEADER} ${text}`));
    }
    return answer;
  }

  capture(session: unknown): void {
    this.recap?.store.capture(session);
  }

  /** Speak queued notices; the response they trigger may not change the session (runVoiceTool). */
  notice(text: string, requestId?: string): void {
    this.conversation.noticeSent();
    this.call.send(voiceUserMessage(text));
    // Match this exact announcement even if another response starts while the request is in transit.
    const response = requestId ? { metadata: { birdsongResult: requestId }, tool_choice: "none" } : undefined;
    this.call.send({ type: "response.create", response });
  }

  /** Settings changed the speaking voice: switch the live call now (desktop or phone); new calls read settings. */
  voiceChanged(): void {
    if (!this.call.current) return;
    this.call.send(voiceOutputUpdate(this.sessions.getSettings().voiceName));
  }

  /** The session was renamed: give the live call its new title. */
  renamed(session: Session): void {
    if (this.call.current) this.call.send(voiceInstructionsUpdate(this.sessions.getSettings(), session));
  }
}
