import type { AgentPermissionRequest } from "../../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../../shared/agentQuestion";
import { errorMessage } from "../../../shared/errorMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import type { VoiceDirectPlay } from "../../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../../shared/voiceStatus";
import { currentPlatform } from "../../platform/currentPlatform";
import type { SessionManager } from "../../sessions/SessionManager";
import type { VoicePreferencesStore } from "../memory/VoicePreferencesStore";
import { voiceHistory } from "../memory/voiceHistory";
import { voiceVocabulary } from "../memory/voiceVocabulary";
import { voiceKeyStore } from "../voiceKeyStore";
import { ackSound } from "./ackSound";
import { DirectSpeaker } from "./DirectSpeaker";
import { DirectStt, type SttEvent } from "./DirectStt";
import { permissionChoice, permissionPrompt } from "./permissionSpeech";
import { answerQuestionAsk, newQuestionAsk, questionPrompt, type QuestionAsk } from "./questionSpeech";
import { speakableText } from "./speakableText";
import type { SpeakerEcho } from "./SpeakerEcho";
import { isStopCommand } from "./stopCommand";
import { isStopListeningCommand } from "./stopListeningCommand";
import { sttLanguage } from "./sttLanguage";

/** Backchannels and stray noises that should never become a prompt; real answers bypass this when a question waits. */
const BACKCHANNEL = /^(?:m+h*m*|h+m+|u+h+|mm+|hmm+|uh+|um+|er+|ah+|oh+|yeah|yep|yup|ok(?:ay)?|right|sure|hi+|hello)[.!?\s]*$/i;

type Deps = {
  sessions: SessionManager;
  preferences: VoicePreferencesStore;
  /** The session voice is on, or null while it is off. */
  voicedId: () => string | null;
  emitPlay: (event: VoiceDirectPlay) => void;
  setActivity: (activity: VoiceStatus["activity"]) => void;
  resetIdle: () => void;
  pauseMic: () => void;
  onFatal: (message: string) => void;
};

type Awaiting =
  | { kind: "question"; ask: QuestionAsk }
  | { kind: "permission"; request: AgentPermissionRequest };

/**
 * Mic transcripts go straight to the session as prompts. Speech synthesis reads back its
 * replies, questions and approval requests.
 */
export class DirectVoiceCall {
  /** The playback device can change during a call. Only the chime follows this gain. */
  ackGain = 1;
  echo?: SpeakerEcho;
  private stt: DirectStt | null = null;
  private readonly speaker: DirectSpeaker;
  private awaiting?: Awaiting;
  private agentBusy = false;
  private ended = false;

  constructor(private readonly deps: Deps) {
    this.speaker = new DirectSpeaker({
      key: () => this.key,
      voiceId: () => deps.sessions.getSettings().voiceName,
      echo: () => this.echo,
      emit: deps.emitPlay,
    });
  }

  private key: string | null = null;

  /** A handoff can reuse speech recognition once it can queue audio. */
  get started(): boolean {
    return this.stt !== null;
  }

  /** Only the device providing audio needs microphone permission. */
  async start(desktopMic: boolean): Promise<void> {
    const sessionId = this.deps.voicedId();
    const session = sessionId ? this.deps.sessions.getSession(sessionId) : undefined;
    if (!session) throw new Error("Voice has no session.");
    this.key = await voiceKeyStore.read();
    if (this.ended) return;
    if (!this.key) throw new Error("Add your Inworld API key in Settings → Voice.");
    if (desktopMic) await currentPlatform.get().allowMic();
    const settings = this.deps.sessions.getSettings();
    const [preferences, recent] = await Promise.all([
      this.deps.preferences.read().catch(() => undefined),
      this.deps.sessions.getTranscript(session.id).then(voiceHistory).catch(() => []),
    ]);
    if (this.ended) return;
    this.stt = new DirectStt(
      this.key,
      {
        language: sttLanguage(settings.voiceLanguage),
        prompts: voiceVocabulary(session, preferences?.vocabulary ?? [], recent),
      },
      (event) => this.onStt(event),
    );
    this.stt.start();
  }

  /** One PCM16 16 kHz mono chunk from the active microphone. */
  audio(pcm: Uint8Array): void {
    this.stt?.sendAudio(pcm);
  }

  /** The user tapped Interrupt: drop the rest of the reply and keep listening. */
  interrupt(): void {
    this.speaker.stop();
    this.refresh();
  }

  stop(): void {
    this.ended = true;
    this.stt?.end();
    this.stt = null;
    this.speaker.stop();
  }

  // --- SessionObserver-facing ---

  /** A finished turn (or a plain notice): speak the reply text; false when there was nothing to say. */
  turnFinished(result: TranscriptTurn | string): boolean {
    this.agentBusy = false;
    const text = typeof result === "string" ? result : speakableText(result.assistant?.text ?? "");
    const spoke = !!text.trim();
    if (spoke) void this.speak(text);
    this.refresh();
    return spoke;
  }

  questionAsked(question: AgentQuestion): void {
    const ask = newQuestionAsk(question);
    this.awaiting = { kind: "question", ask };
    this.agentBusy = false;
    void this.speak(questionPrompt(ask));
    this.refresh();
  }

  permissionRequested(request: AgentPermissionRequest): void {
    this.awaiting = { kind: "permission", request };
    this.agentBusy = false;
    void this.speak(permissionPrompt(request));
    this.refresh();
  }

  /** Ask what the session was already waiting for when the call started. */
  askPending(): void {
    const sessionId = this.deps.voicedId();
    const session = sessionId ? this.deps.sessions.getSession(sessionId) : undefined;
    if (session?.permissionRequest) this.permissionRequested(session.permissionRequest);
    else if (session?.question) this.questionAsked(session.question);
  }

  sessionError(error: string): void {
    this.agentBusy = false;
    void this.speak(`The agent hit an error. ${error.slice(0, 300)}`);
    this.refresh();
  }

  // --- STT events ---

  private onStt(event: SttEvent): void {
    if (this.ended) return;
    if (event.type === "speechStarted") {
      // Speech activity alone is not barge-in — speaker bleed triggers it. The final transcript decides.
      this.deps.resetIdle();
      return;
    }
    if (event.type === "error") return this.deps.onFatal(event.message);
    if (event.type === "final") void this.heard(event.text);
  }

  private async heard(text: string): Promise<void> {
    const sessionId = this.deps.voicedId();
    if (!sessionId || this.ended) return;
    this.deps.resetIdle();
    if (isStopCommand(text)) {
      this.awaiting = undefined;
      this.agentBusy = false;
      this.speaker.stop();
      void this.deps.sessions.cancelPrompt(sessionId);
      void this.speak("Okay, stopping.");
      return;
    }
    // Speaker leakage must not cut off a reply, answer a question or enqueue a prompt.
    if (this.echo?.matches(text)) return;
    // Only the mic pauses: the agent, its speech and a waiting question carry on.
    if (isStopListeningCommand(text)) return this.deps.pauseMic();
    if (this.awaiting) {
      if (this.awaitingCurrent(sessionId)) {
        this.speaker.stop();
        await this.answerAwaiting(sessionId, text);
        return;
      }
      this.awaiting = undefined;
    }
    if (BACKCHANNEL.test(text)) return;
    this.speaker.stop();
    const session = this.deps.sessions.getSession(sessionId);
    if (!session) return;
    this.agentBusy = true;
    void this.deps.sessions.enqueuePrompt(sessionId, text, { fromUser: true });
    this.refresh();
    void this.speaker.play(ackSound(this.ackGain)).finally(() => this.refresh());
  }

  /** The waiting question or approval is still the session's oldest pending one. */
  private awaitingCurrent(sessionId: string): boolean {
    const session = this.deps.sessions.getSession(sessionId);
    if (!session || !this.awaiting) return false;
    return this.awaiting.kind === "question"
      ? session.question?.requestId === this.awaiting.ask.question.requestId
      : session.permissionRequest?.requestId === this.awaiting.request.requestId;
  }

  private async answerAwaiting(sessionId: string, text: string): Promise<void> {
    const awaiting = this.awaiting!;
    if (awaiting.kind === "permission") {
      const optionId = permissionChoice(awaiting.request, text);
      if (!optionId) return void this.speak(`Sorry, I didn't catch that. ${permissionPrompt(awaiting.request)}`);
      this.awaiting = undefined;
      this.agentBusy = true;
      this.deps.sessions.permissions.answer(sessionId, awaiting.request.requestId, optionId);
      this.refresh();
      return;
    }
    const result = answerQuestionAsk(awaiting.ask, text);
    if (result.type === "retry") {
      return void this.speak(`Sorry, I didn't catch that. ${questionPrompt(awaiting.ask)}`);
    }
    if (result.type === "advance") {
      this.awaiting = { kind: "question", ask: result.ask };
      return void this.speak(questionPrompt(result.ask));
    }
    this.awaiting = undefined;
    this.agentBusy = true;
    this.deps.sessions.questions.answer(
      sessionId,
      awaiting.ask.question.requestId,
      result.type === "decline" ? { action: "decline" } : result.reply,
    );
    this.refresh();
  }

  /** Speak `text` aloud; the agent's own turn already records what was said. */
  private async speak(text: string): Promise<void> {
    const sessionId = this.deps.voicedId();
    if (!sessionId || this.ended) return;
    try {
      await this.speaker.speak(text);
    } catch (error) {
      void this.deps.sessions.noteVoiceError(sessionId, `Voice speech failed: ${errorMessage(error)}`);
    }
    this.refresh();
  }

  private refresh(): void {
    this.deps.setActivity(this.speaker.speaking ? "speaking" : this.agentBusy ? "thinking" : "idle");
  }
}
