import type { VoiceStatus } from "../../shared/voiceStatus";
import { realtimeErrorMessage } from "./realtimeErrorMessage";
import type { VoiceConversation } from "./VoiceConversation";

type Host = {
  setStatus: (patch: Partial<VoiceStatus>) => void;
  resetIdle: () => void;
  pokeNotices: () => void;
  runTool: (event: Record<string, unknown>) => Promise<void>;
};

/** Route realtime server events into conversation state, activity and tools. */
export class VoiceServerEvents {
  constructor(private readonly conversation: VoiceConversation, private readonly host: Host) {}

  handle(event: Record<string, unknown>): void {
    const c = this.conversation;
    const error = realtimeErrorMessage(event);
    if (error) this.host.setStatus({ error });
    switch (event.type) {
      case "input_audio_buffer.speech_started":
        // Speech cancels any notice response, so what follows is the user's.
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
        this.host.setStatus({ activity: "thinking" });
        return;
      case "conversation.item.input_audio_transcription.completed":
        if (c.heard(event.transcript)) this.host.resetIdle();
        return;
      case "response.created":
        c.responseStarted();
        this.host.setStatus({ activity: "thinking" });
        return;
      case "response.content_part.added":
      case "output_audio_buffer.started":
        this.host.setStatus({ activity: "speaking" });
        return;
      case "output_audio_buffer.stopped":
        c.audioStopped();
        this.host.setStatus({ activity: "idle" });
        this.host.pokeNotices();
        return;
      case "response.output_audio_transcript.done":
        return c.said(event.transcript);
      case "response.done":
        c.responseEnded();
        this.host.setStatus({ activity: "idle" });
        this.host.pokeNotices();
        return;
      case "response.function_call_arguments.done":
        void this.host.runTool(event);
        return;
    }
  }
}
