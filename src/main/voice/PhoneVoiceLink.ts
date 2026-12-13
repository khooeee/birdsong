import type { WebSocket } from "ws";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { DirectVoicePeer } from "./direct/DirectVoicePeer";
import type { PhoneVoiceClientMessage } from "./phoneVoiceMessages";
import { PhoneVoiceSocket } from "./PhoneVoiceSocket";

export type PhoneVoiceParams = { sessionId?: string; resume?: boolean; micPaused?: boolean; ackGain?: number };

type Deps = {
  requireSession: (sessionId: string) => void;
  voicedId: () => string | null;
  status: () => VoiceStatus;
  begin: (sessionId: string) => void;
  takeFromDesktop: () => void;
  endCall: () => void;
  stop: () => void;
  fail: (message: string) => void;
  open: () => void;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  phoneWaitReset: () => void;
  directPeer: () => DirectVoicePeer;
};

/** Refused before touching voice state: the phone must not retry. */
class PhoneVoiceRefuse extends Error {}

/**
 * A phone's direct voice call over `/voice/phone`: the socket itself starts (or resumes) the
 * call, carries mic PCM up and TTS PCM down. The STT/TTS pipeline survives a socket drop so a
 * reconnect resumes without rebuilding it; the idle timer still ends a call the phone abandons.
 */
export class PhoneVoiceLink {
  private socket: PhoneVoiceSocket | null = null;

  constructor(private readonly deps: Deps) {}

  /** The upgraded socket: start or resume the call, then attach it as the play sink. */
  async attach(ws: WebSocket, params: PhoneVoiceParams): Promise<void> {
    const socket = new PhoneVoiceSocket(ws, {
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
      await this.start(params.sessionId ?? "", params.resume === true, params.micPaused === true);
    } catch (error) {
      if (error instanceof PhoneVoiceRefuse) socket.fail(error.message, true);
      else {
        this.deps.fail(errorMessage(error));
        socket.fail(errorMessage(error));
      }
      return;
    }
    this.socket?.end();
    this.socket = socket;
    this.deps.directPeer().setPlaySink((event) => socket.play(event), params.ackGain);
    this.deps.open();
    if (this.deps.status().state === "listening") socket.sendOpen();
    else socket.fail(this.deps.status().error ?? "Voice is not listening.");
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

  private async start(sessionId: string, resume: boolean, micPaused: boolean): Promise<void> {
    if (!sessionId) throw new PhoneVoiceRefuse("sessionId is required.");
    const phoneOn = this.deps.voicedId() === sessionId && this.deps.status().peer === "phone";
    if (resume && !phoneOn) throw new PhoneVoiceRefuse("Voice is off.");
    try {
      this.deps.requireSession(sessionId);
    } catch (error) {
      throw new PhoneVoiceRefuse(errorMessage(error));
    }
    if (this.deps.voicedId() !== sessionId) this.deps.stop();
    const status = this.deps.status();
    if (status.state === "off") this.deps.begin(sessionId);
    else if (status.peer === "desktop") this.deps.takeFromDesktop();
    // The attaching phone declares its own mute state; nothing else may pause its mic.
    this.deps.setStatus({ peer: "phone", micPaused: micPaused });
    const peer = this.deps.directPeer();
    if (!peer.active) {
      this.deps.endCall();
      this.deps.setStatus({ state: "connecting", activity: "idle", error: null });
      await peer.connectPhone();
    } else {
      this.deps.setStatus({ state: "connecting", activity: "idle" });
    }
    this.deps.phoneWaitReset();
  }

  private audio(pcm: Uint8Array): void {
    if (this.deps.status().peer !== "phone") return;
    this.deps.directPeer().audio(pcm);
  }

  private control(message: PhoneVoiceClientMessage): void {
    if (message.type === "stop") {
      if (this.deps.status().peer === "phone") this.deps.stop();
      return;
    }
    this.deps.setStatus({ micPaused: message.paused });
  }

  /** The socket dropped: keep the call for a resume, but only the phone's minute to return. */
  private closed(socket: PhoneVoiceSocket): void {
    if (this.socket !== socket) return;
    this.socket = null;
    this.deps.directPeer().setPlaySink(null);
    const status = this.deps.status();
    if (status.state === "off" || status.peer !== "phone") return;
    this.deps.setStatus({ state: "connecting", activity: "idle" });
    this.deps.phoneWaitReset();
  }
}
