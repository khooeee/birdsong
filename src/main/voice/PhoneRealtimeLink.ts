import type { Session } from "../../shared/session";
import type { VoiceStatus } from "../../shared/voiceStatus";
import { errorMessage } from "../../shared/errorMessage";
import type { SessionManager } from "../sessions/SessionManager";
import type { VoiceServerEvents } from "./VoiceServerEvents";
import { prepareVoiceCall } from "./prepareVoiceCall";

export type VoicePeer = VoiceStatus["peer"];

type Deps = {
  sessions: SessionManager;
  requireSession: (sessionId: string) => Session;
  voicedId: () => string | null;
  status: () => VoiceStatus;
  begin: (sessionId: string) => void;
  takeFromDesktop: () => void;
  endCall: () => void;
  stop: () => void;
  fail: (message: string) => void;
  setStatus: (patch: Partial<VoiceStatus>) => void;
  phoneWaitReset: () => void;
  key: () => string | null;
  setKey: (key: string | null) => void;
  phoneMicStart: () => void;
  directActive: () => boolean;
  openSettings: () => void;
  connectCall: (key: string, offer: string, session: Session, events: VoiceServerEvents) => Promise<string>;
  serverEvents: () => VoiceServerEvents;
};

/**
 * A phone's realtime voice call: the phone holds the WebRTC call to Inworld itself, and this
 * Mac keeps the key, runs the tools and coordinates the mic. Older app versions still use it;
 * direct voice (`PhoneVoiceLink`) replaces it once the apps update.
 */
export class PhoneRealtimeLink {
  constructor(private readonly deps: Deps) {}

  /** A phone can take over from the desktop. Refuse a reconnect if voice stopped or moved meanwhile. */
  async start(sessionId: string, resume: boolean, paused?: boolean): Promise<RTCIceServer[] | null> {
    const phoneOn = this.deps.voicedId() === sessionId && this.deps.status().peer === "phone";
    if (resume && !phoneOn) return null;
    if (paused === undefined && this.deps.voicedId() === sessionId && this.deps.status().micPaused) return null;
    this.deps.requireSession(sessionId);
    if (this.deps.voicedId() !== sessionId) this.deps.stop();
    if (this.deps.status().state === "off") this.deps.begin(sessionId);
    else if (this.deps.status().peer === "desktop") this.deps.takeFromDesktop();
    // Either end may have paused just before the old connection dropped.
    this.deps.setStatus({ peer: "phone", micPaused: this.deps.status().micPaused || paused === true });
    try {
      // Key, mic access and ICE servers for the phone's realtime call; null if voice stopped meanwhile.
      this.deps.endCall();
      this.deps.setStatus({ state: "connecting", activity: "idle", error: null });
      if (!this.deps.sessions.getSettings().voiceModel?.trim()) throw new Error("Enter a model in Settings → Voice.");
      const { key, iceServers } = await prepareVoiceCall(false, this.deps.openSettings);
      if (this.deps.status().state !== "connecting") return null;
      this.deps.setKey(key);
      if (paused !== undefined) this.deps.phoneMicStart();
      this.deps.phoneWaitReset();
      return iceServers;
    } catch (error) {
      this.deps.fail(errorMessage(error));
      throw error;
    }
  }

  /** The peer's SDP offer → Inworld's answer, with main attached to the call (the key never leaves main). */
  async answer(offer: string, peer: VoicePeer): Promise<string> {
    const key = this.deps.key();
    if (!key || this.deps.status().state !== "connecting" || this.deps.status().peer !== peer || this.deps.directActive()) {
      throw new Error("Voice is not connecting.");
    }
    const session = this.deps.requireSession(this.deps.status().sessionId ?? "");
    return this.deps.connectCall(key, offer, session, this.deps.serverEvents());
  }

  stopPhone(): void {
    if (this.deps.status().peer === "phone") this.deps.stop();
  }

  /** The sideband is gone: the phone resumes by itself once it can. */
  callEnded(): void {
    this.deps.endCall();
    this.deps.setStatus({ state: "connecting", activity: "idle" });
    this.deps.phoneWaitReset();
  }
}
