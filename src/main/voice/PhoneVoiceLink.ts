import { errorMessage } from "../../shared/errorMessage";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { DirectVoicePeer } from "./direct/DirectVoicePeer";
import type { PhoneVoiceClientMessage } from "./phoneVoiceMessages";
import { PhoneVoiceSocket } from "./PhoneVoiceSocket";
import type { VoiceChannel } from "./VoiceChannel";

export type PhoneVoiceParams = {
  sessionId?: string;
  resume?: boolean;
  micPaused?: boolean;
  ackGain?: number;
  /** Read out a question or approval that was waiting before the call, for a device that can't show it. */
  askPending?: boolean;
};

type Deps = {
  requireSession: (sessionId: string) => void;
  voicedId: () => string | null;
  status: () => VoiceStatus;
  begin: (sessionId: string) => void;
  takeFromDesktop: () => void;
  stop: () => void;
  fail: (message: string) => void;
  markListening: () => void;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  phoneWaitReset: () => void;
  directPeer: DirectVoicePeer;
};

/**
 * A phone's direct voice call over `/voice/phone`: the socket itself starts (or resumes) the
 * call, carries mic PCM up and TTS PCM down. The STT/TTS pipeline survives a socket drop so a
 * reconnect resumes without rebuilding it; the idle timer still ends a call the phone abandons.
 */
export class PhoneVoiceLink {
  private socket: PhoneVoiceSocket | null = null;

  constructor(private readonly deps: Deps) {}

  /** A connected device: start or resume the call, then attach it as the play sink. */
  async attach(channel: VoiceChannel, params: PhoneVoiceParams): Promise<void> {
    const socket = new PhoneVoiceSocket(channel, {
      // Only the current socket's frames count: a replaced socket can't steer the new call.
      audio: (pcm) => {
        if (this.socket === socket) this.audio(pcm);
      },
      control: (message) => {
        if (this.socket === socket) this.control(message);
      },
      closed: () => this.closed(socket),
    });
    try {
      this.claim(params.sessionId ?? "", params.resume === true);
    } catch (error) {
      return socket.fail(errorMessage(error), true);
    }
    // Another device took over this session's call. Told only that it ended, the first one would resume it and take it back.
    this.socket?.fail("Voice moved to another device.", true);
    // A stop, disconnect or handoff during speech setup must invalidate this socket.
    this.socket = socket;
    this.deps.setStatus({ peer: "phone", micPaused: params.micPaused === true, state: "connecting", activity: "idle" });
    try {
      if (!this.deps.directPeer.active) await this.deps.directPeer.connectPhone();
    } catch (error) {
      if (this.socket !== socket) return;
      this.socket = null;
      const message = errorMessage(error);
      socket.fail(message);
      return this.deps.fail(message);
    }
    if (this.socket !== socket) return;
    this.deps.directPeer.setPlaySink((event) => socket.play(event), params.ackGain, socket.echo);
    this.deps.markListening();
    if (this.deps.status().state !== "listening") {
      return socket.fail(this.deps.status().error ?? "Voice is not listening.");
    }
    socket.sendOpen();
    if (params.askPending) this.deps.directPeer.askPending();
  }

  /** Voice ended on the Mac: tell the phone to hang up. */
  end(): void {
    const socket = this.socket;
    this.socket = null;
    socket?.end();
  }

  /** What the agent is doing, for the phone's live indicator. */
  activity(activity: VoiceStatus["activity"]): void {
    this.socket?.sendActivity(activity);
  }

  /** The phone owns its mic state: it pauses, then reports back with its own `mic` message. */
  pauseMic(): void {
    this.socket?.sendPauseMic();
  }

  /** Reject stale resumes before changing the current call. */
  private claim(sessionId: string, resume: boolean): void {
    if (!sessionId) throw new Error("sessionId is required.");
    const phoneOn = this.deps.voicedId() === sessionId && this.deps.status().peer === "phone";
    if (resume && !phoneOn) throw new Error("Voice is off.");
    this.deps.requireSession(sessionId);
    if (this.deps.voicedId() !== sessionId) this.deps.stop();
    const status = this.deps.status();
    if (status.state === "off") this.deps.begin(sessionId);
    else if (status.peer === "desktop") this.deps.takeFromDesktop();
  }

  private audio(pcm: Uint8Array): void {
    const status = this.deps.status();
    if (status.peer !== "phone" || status.micPaused) return;
    this.deps.directPeer.audio(pcm);
  }

  private control(message: PhoneVoiceClientMessage): void {
    if (message.type === "stop") {
      if (this.deps.status().peer === "phone") this.deps.stop();
      return;
    }
    if (message.type === "interrupt") return this.deps.directPeer.interrupt();
    if (message.type === "mic") this.deps.setStatus({ micPaused: message.paused });
  }

  /** The socket dropped: keep the call for a resume, but only the phone's minute to return. */
  private closed(socket: PhoneVoiceSocket): void {
    if (this.socket !== socket) return;
    this.socket = null;
    this.deps.directPeer.setPlaySink(null);
    const status = this.deps.status();
    if (status.state === "off" || status.peer !== "phone") return;
    this.deps.setStatus({ state: "connecting", activity: "idle" });
    this.deps.phoneWaitReset();
  }
}
