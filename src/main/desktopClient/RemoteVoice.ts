import type { WebContents } from "electron";
import type { BirdsongEvents, SessionListPayload } from "../../shared/birdsongEvents";
import { errorMessage } from "../../shared/errorMessage";
import type { VoiceConnectionEvent } from "../../shared/voiceConnectionEvent";
import { voiceOff } from "../../shared/voiceOff";
import type { VoiceStatus } from "../../shared/voiceStatus";
import { keepWindowAwake } from "../lifecycle/keepWindowAwake";
import { ensureMicAccess } from "../voice/ensureMicAccess";
import type { MicHolder } from "../voice/MicHolder";
import type { HostAddress } from "./HostAddress";
import { HostVoiceCall } from "./HostVoiceCall";

/** Calls in a row that end or never open before voice gives up. */
const MAX_FAILURES = 5;

type Deps = {
  contents: WebContents;
  computer: () => { name: string; address: HostAddress };
  mic: MicHolder;
  send: <K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]) => void;
};

/**
 * Voice in a remote window, on one of its sessions at a time. The page uses this computer's microphone and speakers
 * as for its own voice; the other computer hears it as one more phone. A dropped call resumes with the mic as it was.
 */
export class RemoteVoice {
  private current: VoiceStatus = voiceOff;
  private call: HostVoiceCall | null = null;
  private list: SessionListPayload | null = null;
  /** The call was live at least once since voice started, so a drop resumes it instead of failing. */
  private wasLive = false;
  private failures = 0;
  private retry: NodeJS.Timeout | undefined;
  /** Bumped when voice starts or ends, for a start still waiting for microphone access. */
  private run = 0;

  constructor(private readonly deps: Deps) {}

  get status(): VoiceStatus {
    return this.current;
  }

  /** This window's call is on the session and plays its replies. While it reconnects, they are lost. */
  plays(sessionId: string): boolean {
    return this.current.state === "listening" && this.current.sessionId === sessionId;
  }

  async toggle(sessionId: string): Promise<void> {
    if (this.current.state !== "off" && this.current.sessionId === sessionId) this.stop();
    else await this.start(sessionId);
  }

  setMicPaused(sessionId: string, paused: boolean): void {
    if (this.current.state === "listening" && this.current.sessionId === sessionId) this.pauseMic(paused);
  }

  /** A PCM16 16 kHz mono mic chunk from the page. */
  audio(pcm: Uint8Array): void {
    if (this.current.state === "listening" && !this.current.micPaused) this.call?.audio(pcm);
  }

  /** The page's microphone and speakers. */
  handleConnection(event: VoiceConnectionEvent): void {
    if (this.current.state === "off") return;
    if (event.type === "open") return this.live();
    if (event.type === "failed") {
      this.call?.stop();
      return this.finish(event.error);
    }
    // The page reloaded. A call that is still opening connects it later.
    if (this.call?.open) this.connectPage();
  }

  /** The window's sessions changed. Voice goes to the one it opens. */
  follow(list: SessionListPayload): void {
    const opened = list.activeTabId === this.list?.activeTabId ? null : list.activeTabId;
    this.list = list;
    const { state, sessionId, sessionTitle } = this.current;
    if (state === "off" || !sessionId) return;
    const title = this.titleOf(sessionId);
    if (title === null) return this.stop();
    if (opened && opened !== sessionId && this.titleOf(opened) !== null) return void this.start(opened);
    if (title !== sessionTitle) this.setStatus({ sessionTitle: title });
  }

  /** This computer woke up. */
  refresh(): void {
    this.call?.drop();
  }

  readonly stop = (): void => {
    if (this.current.state === "off") return;
    this.call?.stop();
    this.finish(null);
  };

  /** Voice on another session moves here, with the mic paused or not as it was. */
  private async start(sessionId: string): Promise<void> {
    const run = ++this.run;
    if (this.current.state !== "off") this.leaveCall();
    this.wasLive = false;
    this.failures = 0;
    const { micPaused } = this.current;
    this.setStatus({ ...voiceOff, state: "connecting", micPaused, sessionId, sessionTitle: this.titleOf(sessionId) });
    this.deps.mic.take(this.stop);
    try {
      await ensureMicAccess();
    } catch (error) {
      if (run === this.run) this.finish(errorMessage(error));
      return;
    }
    if (run === this.run) this.connect(sessionId, false);
  }

  private connect(sessionId: string, resume: boolean): void {
    this.call = new HostVoiceCall({ computer: this.deps.computer(), sessionId, resume, micPaused: this.current.micPaused }, {
      opened: () => this.connectPage(),
      play: (event) => this.deps.send("voice:direct:play", event),
      activity: (activity) => { if (this.current.state === "listening") this.setStatus({ activity }); },
      pauseMic: () => this.pauseMic(true),
      dropped: (reason) => this.dropped(sessionId, reason),
      // Voice stopped or moved while this window was away, which is no error.
      refused: (reason) => this.finish(resume ? null : reason),
    });
  }

  /** Have the page open the microphone; it reports back with `open` or `failed`. */
  private connectPage(): void {
    this.setStatus({ state: "connecting", activity: "idle" });
    this.deps.send("voice:command", { type: "direct", micPaused: this.current.micPaused });
  }

  private live(): void {
    if (!this.call?.open) return;
    this.wasLive = true;
    this.failures = 0;
    this.setStatus({ state: "listening", activity: "idle" });
  }

  private pauseMic(paused: boolean): void {
    if (this.current.micPaused === paused) return;
    this.call?.setMicPaused(paused);
    this.deps.send("voice:command", { type: "mic", paused });
    this.setStatus({ micPaused: paused });
  }

  private dropped(sessionId: string, reason: string): void {
    this.failures += 1;
    if (!this.wasLive || this.failures > MAX_FAILURES) return this.finish(reason);
    this.leaveCall();
    this.setStatus({ state: "connecting", activity: "idle" });
    // At once the first time (usually a network switch), then back off.
    const delay = this.failures === 1 ? 0 : 1000 * 2 ** (this.failures - 2);
    this.retry = setTimeout(() => this.connect(sessionId, true), delay);
  }

  /** The session stays, so its button can show the error. */
  private finish(error: string | null): void {
    this.run += 1;
    this.leaveCall();
    this.setStatus({ state: "off", activity: "idle", micPaused: false, error });
  }

  private leaveCall(): void {
    clearTimeout(this.retry);
    this.call?.close();
    this.call = null;
    this.deps.send("voice:command", { type: "disconnect" });
  }

  private titleOf(sessionId: string): string | null {
    const { list } = this;
    return [...list?.pinned ?? [], ...list?.unpinned ?? []].find(({ id }) => id === sessionId)?.title ?? null;
  }

  private setStatus(patch: Partial<VoiceStatus>): void {
    this.current = { ...this.current, ...patch };
    this.deps.send("voice:status", this.current);
    // A hidden page may sleep, which would cut the call off.
    keepWindowAwake(this.deps.contents, "desktopVoice", this.current.state !== "off");
  }
}
