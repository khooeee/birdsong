import type { Cores3Sessions } from "./Cores3Sessions";
import { Cores3Channel } from "./Cores3Channel";
import type { Cores3Speaker } from "./Cores3Speaker";

/** Up and Down are often tapped several times in a row; a call moves once they stop. */
const SETTLE_MS = 700;

export type Cores3RemoteDeps = {
  sessions: Cores3Sessions;
  /** Call the shown session. */
  startCall: (channel: Cores3Channel) => void;
};

type Link = {
  speaker: Cores3Speaker;
  send: (message: object) => void;
  /** A call started or ended. */
  onCall: (active: boolean) => void;
};

/** What a connected CoreS3 does: shows one session at a time, and holds the call with it. */
export class Cores3Remote {
  private call: Cores3Channel | null = null;
  /** The call's session had a reply waiting when it started, which nobody has heard. */
  private unreadBefore = false;
  private moving: ReturnType<typeof setTimeout> | undefined;
  private lastShown = "";
  private readonly unsubscribe: () => void;

  constructor(private readonly deps: Cores3RemoteDeps, private readonly link: Link) {
    this.unsubscribe = deps.sessions.onChange(() => this.refresh());
    this.show();
  }

  receive(message: Record<string, unknown>): void {
    if (message.type === "consumed" && typeof message.frames === "number") this.link.speaker.consumed(message.frames);
    else if (message.type === "step") this.step(message.by === -1 ? -1 : 1, message.call === true);
    else if (message.type === "call") this.startCall();
    else if (message.type === "stop") this.hangUp();
    else this.call?.receive(message);
  }

  receiveAudio(pcm: Uint8Array): void {
    this.call?.receiveAudio(pcm);
  }

  /** The CoreS3 disconnected. */
  end(): void {
    this.unsubscribe();
    this.hangUp();
  }

  /**
   * Show the next session, and take a call that is on along. The CoreS3 waits for the answer: the session to show,
   * then "ended" if its call ended here while the tap was on its way.
   */
  private step(by: number, inCall: boolean): void {
    const talking = this.call !== null || this.moving !== undefined;
    this.hangUp();
    this.deps.sessions.step(by);
    this.show(true);
    if (talking) this.moving = setTimeout(() => this.startCall(), SETTLE_MS);
    else if (inCall) this.link.send({ type: "ended" });
  }

  private startCall(): void {
    this.hangUp();
    const call: Cores3Channel = new Cores3Channel(this.link.speaker, this.link.send, () => {
      if (this.call !== call) return;
      this.call = null;
      this.link.onCall(false);
    });
    this.call = call;
    this.unreadBefore = this.deps.sessions.current()?.unread === true;
    this.link.onCall(true);
    this.deps.startCall(call);
  }

  private hangUp(): void {
    clearTimeout(this.moving);
    this.moving = undefined;
    this.call?.hangUp();
  }

  /** A reply during a call is read aloud, so it doesn't count as unread. */
  private refresh(): void {
    const session = this.call && !this.unreadBefore ? this.deps.sessions.current() : undefined;
    if (session?.unread) return this.deps.sessions.markRead(session.id);
    this.show();
  }

  private show(always = false): void {
    const shown = this.deps.sessions.shown();
    const key = JSON.stringify(shown);
    if (key === this.lastShown && !always) return;
    this.lastShown = key;
    this.link.send({ type: "session", ...shown });
  }
}
