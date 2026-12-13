import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { TranscriptTurn } from "../../shared/transcript";
import type { SessionObserver } from "../sessions/SessionObserver";
import type { DirectObserver } from "./direct/DirectObserver";
import type { VoiceAnnouncer } from "./VoiceAnnouncer";

/**
 * Sends session events to the live call's observer: direct voice on the desktop, the realtime
 * announcer on the phone. With no direct call the announcer sees everything, as before.
 */
export class VoiceObserverRouter implements SessionObserver {
  constructor(
    private readonly announcer: VoiceAnnouncer,
    private readonly direct: () => DirectObserver | null,
  ) {}

  promptComplete(sessionId: string, result: TranscriptTurn | string): boolean {
    return this.direct()?.promptComplete(sessionId, result) ?? this.announcer.promptComplete(sessionId, result);
  }

  questionAsked(sessionId: string, question: AgentQuestion): void {
    const observer = this.direct();
    if (observer) observer.questionAsked(sessionId, question);
    else this.announcer.questionAsked(sessionId, question);
  }

  permissionRequested(sessionId: string, request: AgentPermissionRequest): void {
    const observer = this.direct();
    if (observer) observer.permissionRequested(sessionId, request);
    else this.announcer.permissionRequested(sessionId, request);
  }

  sessionError(sessionId: string, error: string): void {
    const observer = this.direct();
    if (observer) observer.sessionError(sessionId, error);
    else this.announcer.sessionError(sessionId, error);
  }
}
