import { WebSocket } from "ws";
import type { BirdsongEvents, SessionListPayload } from "../../shared/birdsongEvents";
import type { Confirmation } from "../../shared/confirmation";
import type { HostMessage, WindowMessage } from "../../shared/desktopLink/desktopLinkMessages";
import type { HostLinkStatus } from "../../shared/desktopLink/hostLinkStatus";
import type { HostChannel } from "../../shared/desktopLink/ipcChannels";
import { linkValue } from "../../shared/desktopLink/linkValue";
import { SessionListReader } from "../../shared/desktopLink/SessionListReader";
import { TurnDeltaReader } from "../../shared/desktopLink/TurnDeltaReader";
import type { HostAddress } from "./HostAddress";
import { hostSocket } from "./hostSocket";
import { linkFailure, type LinkRefusal } from "./linkFailure";

const CONNECT_TIMEOUT_MS = 10_000;
/** Answers to these keep the link up; one missed round means it is gone, such as after sleep. */
const PING_MS = 15_000;
const RETRY_MS = [1_000, 2_000, 5_000, 10_000, 15_000];

type Deps = {
  name: () => string;
  address: HostAddress;
  /** This app's version. Both computers must run the same one, since they share the window's own requests. */
  version: string;
  /** The session to show again after a lost connection. */
  sessionId: () => string | null;
  onEvent: <K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]) => void;
  onConfirm: (question: Confirmation) => Promise<boolean>;
  onStatus: (status: HostLinkStatus) => void;
};

type Call = { resolve: (value: unknown) => void; reject: (error: Error) => void };

/** A remote window's connection to the computer whose sessions it shows. Reconnects until closed. */
export class HostLink {
  private ws: WebSocket | null = null;
  private current: HostLinkStatus = { state: "connecting", message: null };
  private readonly calls = new Map<number, Call>();
  private lastCall = 0;
  private attempts = 0;
  private timer: NodeJS.Timeout | undefined;
  private closed = false;

  constructor(private readonly deps: Deps) {}

  get status(): HostLinkStatus {
    return this.current;
  }

  /** Drop a connection that sleep may have ended without a word, and connect again right away. */
  refresh(): void {
    this.attempts = 0;
    if (this.ws) this.ws.terminate();
    else this.connect();
  }

  /** Connect now, instead of waiting for the next try. */
  connect(): void {
    if (this.closed || this.ws) return;
    clearTimeout(this.timer);
    const { address, version } = this.deps;
    const url = new URL(`${address.secure ? "wss" : "ws"}://${address.host}:${address.port}/desktop`);
    const sessionId = this.deps.sessionId();
    if (sessionId) url.searchParams.set("sessionId", sessionId);
    const ws = new WebSocket(url, {
      headers: { Authorization: `Bearer ${address.token}` },
      createConnection: hostSocket(address) as never,
      handshakeTimeout: CONNECT_TIMEOUT_MS,
      maxPayload: 0,
    });
    this.ws = ws;
    let refusal: LinkRefusal = null;
    let outdated: string | null = null;
    const lists = new SessionListReader();
    const turns = new TurnDeltaReader();
    let answered = true;
    const ping = setInterval(() => {
      if (!answered) return ws.terminate();
      answered = false;
      if (ws.readyState === ws.OPEN) ws.ping();
    }, PING_MS);
    ws.on("pong", () => { answered = true; });
    ws.on("unexpected-response", (_request, response) => {
      refusal = { status: response.statusCode ?? 0 };
      ws.terminate();
    });
    ws.on("error", (error) => { refusal ??= { error }; });
    ws.on("close", () => {
      clearInterval(ping);
      this.lost(ws, outdated ?? linkFailure(this.deps.name(), address, refusal));
    });
    ws.on("message", (data) => {
      answered = true;
      const message = JSON.parse(String(data)) as HostMessage;
      if (message.type === "hello") {
        if (message.version === version) return this.setStatus({ state: "connected", message: null });
        outdated = `${this.deps.name()} runs Birdsong ${message.version} and this computer runs ${version}. Update the older one.`;
        return ws.close();
      }
      if (this.current.state === "connected") this.receive(message, lists, turns);
    });
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
    this.ws?.terminate();
    this.failCalls();
  }

  call(channel: HostChannel, args: readonly unknown[]): Promise<unknown> {
    if (this.current.state !== "connected" || !this.ws) {
      return Promise.reject(new Error(`Not connected to ${this.deps.name()}.`));
    }
    const id = ++this.lastCall;
    this.post({ type: "call", id, channel, args: args.map((arg) => linkValue.encode(arg)) });
    return new Promise((resolve, reject) => this.calls.set(id, { resolve, reject }));
  }

  private receive(message: Exclude<HostMessage, { type: "hello" }>, lists: SessionListReader, turns: TurnDeltaReader): void {
    const { onEvent } = this.deps;
    switch (message.type) {
      case "result":
        this.calls.get(message.id)?.resolve(linkValue.decode(message.value));
        this.calls.delete(message.id);
        return;
      case "failed":
        this.calls.get(message.id)?.reject(new Error(message.message));
        this.calls.delete(message.id);
        return;
      case "event":
        return onEvent(message.channel, message.payload as never);
      case "sessions":
        return onEvent("sessions:changed", lists.read(message) satisfies SessionListPayload);
      case "turn": {
        const { sessionId, subagentId } = message;
        const turn = turns.read(message, message);
        return subagentId === undefined
          ? onEvent("transcript", { sessionId, turn }) : onEvent("subagent:turn", { sessionId, subagentId, turn });
      }
      case "confirm":
        void this.deps.onConfirm(message.question).then((ok) => this.post({ type: "answer", id: message.id, ok }));
    }
  }

  private post(message: WindowMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  private lost(ws: WebSocket, message: string): void {
    if (this.ws !== ws) return;
    this.ws = null;
    this.failCalls();
    if (this.closed) return;
    if (this.current.state === "connected") this.attempts = 0;
    this.setStatus({ state: "lost", message });
    this.timer = setTimeout(() => this.connect(), RETRY_MS[Math.min(this.attempts++, RETRY_MS.length - 1)]);
  }

  private failCalls(): void {
    const calls = [...this.calls.values()];
    this.calls.clear();
    for (const { reject } of calls) reject(new Error(`Lost the connection to ${this.deps.name()}.`));
  }

  private setStatus(status: HostLinkStatus): void {
    this.current = status;
    this.deps.onStatus(status);
  }
}
