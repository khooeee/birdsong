import { WebSocket } from "ws";
import { isRecord } from "../../shared/isRecord";
import type { VoiceDirectPlay } from "../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../shared/voiceStatus";
import type { PhoneVoiceClientMessage, PhoneVoiceServerMessage } from "../voice/phoneVoiceMessages";
import type { VoiceChannel } from "../voice/VoiceChannel";
import { webSocketChannel } from "../voice/webSocketChannel";
import type { HostAddress } from "./HostAddress";
import { linkFailure } from "./linkFailure";
import { openHostSocket } from "./openHostSocket";

const OPEN_TIMEOUT_MS = 15_000;

type Options = {
  computer: { name: string; address: HostAddress };
  sessionId: string;
  /** Go on with the call a lost connection interrupted; refused if voice ended there meanwhile. */
  resume: boolean;
  micPaused: boolean;
};

type Handlers = {
  /** The other computer is ready to listen. */
  opened: () => void;
  play: (event: VoiceDirectPlay) => void;
  activity: (activity: VoiceStatus["activity"]) => void;
  /** The user asked by voice to stop listening. */
  pauseMic: () => void;
  /** It ended or never opened. */
  dropped: (reason: string) => void;
  /** The other computer turned it down, so trying again is no use. */
  refused: (reason: string) => void;
};

/**
 * One voice call with another computer, over the same socket as a phone's: mic audio up, speech down. Speech
 * recognition, synthesis and the Inworld key stay there. The handlers go quiet once it is stopped, closed or over.
 */
export class HostVoiceCall {
  private readonly ws: WebSocket;
  private readonly channel: VoiceChannel<PhoneVoiceClientMessage>;
  private readonly openTimer = setTimeout(() => this.hungUp(() => this.handlers.dropped("The call didn’t connect.")), OPEN_TIMEOUT_MS);
  private ready = false;
  private over = false;

  constructor({ computer, sessionId, resume, micPaused }: Options, private readonly handlers: Handlers) {
    const { name, address } = computer;
    this.ws = openHostSocket(address, {
      path: "/voice/phone",
      query: { sessionId, resume: resume ? "1" : null, micPaused: micPaused ? "1" : null },
      onClosed: (reason) => this.end(() => this.handlers.dropped(linkFailure(name, address, reason))),
    });
    this.channel = webSocketChannel(this.ws);
    this.channel.listen({
      // A copy, since the bytes share a buffer with others and go on to the page.
      audio: (pcm) => { if (!this.over) handlers.play({ type: "chunk", pcm: new Uint8Array(pcm) }); },
      message: (message) => { if (!this.over && isRecord(message)) this.receive(message as PhoneVoiceServerMessage); },
      closed: () => undefined,
    });
  }

  /** The other computer is listening. */
  get open(): boolean {
    return this.ready && !this.over;
  }

  audio(pcm: Uint8Array): void {
    if (this.open) this.channel.sendAudio(pcm);
  }

  setMicPaused(paused: boolean): void {
    if (this.open) this.channel.send({ type: "mic", paused });
  }

  /** End voice, here and there. */
  stop(): void {
    if (this.over) return;
    this.end();
    const hangUp = () => {
      this.channel.send({ type: "stop" });
      this.channel.close();
    };
    // Without a word, the other computer would wait a minute for this window to come back.
    if (this.ws.readyState === WebSocket.CONNECTING) this.ws.once("open", hangUp);
    else hangUp();
  }

  /** Leave without a word, since another call takes over. */
  close(): void {
    if (this.over) return;
    this.end();
    this.ws.terminate();
  }

  /** The connection may be dead after sleep. */
  drop(): void {
    this.ws.terminate();
  }

  private receive(message: PhoneVoiceServerMessage): void {
    const { handlers } = this;
    switch (message.type) {
      case "open":
        clearTimeout(this.openTimer);
        this.ready = true;
        return handlers.opened();
      case "activity":
        return handlers.activity(message.activity);
      case "mic":
        if (message.paused) handlers.pauseMic();
        return;
      case "play":
        return handlers.play(message.event === "start" ? { type: "start", id: message.id } : { type: message.event });
      case "ended":
        return this.hungUp(() => handlers.dropped(message.reason ?? "The call ended."));
      case "error":
        return this.hungUp(() => (message.conflict ? handlers.refused : handlers.dropped)(message.message));
    }
  }

  private hungUp(report: () => void): void {
    this.end(report);
    this.ws.terminate();
  }

  private end(report?: () => void): void {
    if (this.over) return;
    this.over = true;
    clearTimeout(this.openTimer);
    report?.();
  }
}
