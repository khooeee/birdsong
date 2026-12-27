import type { WebSocket } from "ws";
import type { BirdsongEvents } from "../../shared/birdsongEvents";
import type { Confirmation } from "../../shared/confirmation";
import type { HostMessage, PlainEvent, WindowMessage } from "../../shared/desktopLink/desktopLinkMessages";
import { linkValue } from "../../shared/desktopLink/linkValue";
import { SessionListWriter } from "../../shared/desktopLink/SessionListWriter";
import { errorMessage } from "../../shared/errorMessage";
import type { HostIpc } from "../ipc/HostIpc";
import type { IpcCaller } from "../ipc/IpcCaller";
import type { SessionEventListener } from "../sessions/SessionEventListener";
import type { SessionManager } from "../sessions/SessionManager";
import type { SessionView } from "../sessions/SessionView";
import { TurnStream } from "./TurnStream";

/** Rail updates come in bursts (status, usage, bumps). */
const LIST_THROTTLE_MS = 100;
/** Hold streamed turns back while this much is still on its way. */
const BUSY_BYTES = 1024 * 1024;

type Deps = {
  ipc: HostIpc;
  sessions: SessionManager;
  version: string;
  /** The session the window showed before it lost its connection. */
  sessionId: string | undefined;
};

/** One window on another computer: answers its requests and streams it the sessions it shows. */
export class DesktopConnection implements IpcCaller {
  readonly remote = true;
  readonly view: SessionView;
  private readonly closing = new AbortController();
  private readonly list = new SessionListWriter();
  private readonly turns: TurnStream;
  private listTimer: NodeJS.Timeout | null = null;
  /** Transcripts the window has loaded, `session` or `session/subagent`. The rest are not streamed. */
  private readonly followed = new Set<string>();
  private readonly questions = new Map<number, (ok: boolean) => void>();
  private lastQuestion = 0;

  constructor(private readonly ws: WebSocket, private readonly deps: Deps) {
    const { sessions } = deps;
    this.turns = new TurnStream({
      send: (key, delta) => this.post({ type: "turn", ...key, ...delta }),
      busy: () => ws.bufferedAmount > BUSY_BYTES,
    });
    this.post({ type: "hello", version: deps.version });
    this.view = sessions.views.add(deps.sessionId);
    const unsubscribe = sessions.subscribe(this.onEvent);
    this.closed.addEventListener("abort", () => {
      unsubscribe();
      this.turns.stop();
      if (this.listTimer) clearTimeout(this.listTimer);
      sessions.views.remove(this.view);
      void sessions.newSessionDraft.discardFor(this.view).catch(() => undefined);
      for (const answer of this.questions.values()) answer(false);
    }, { once: true });
    ws.on("message", (data) => this.receive(String(data)));
    ws.on("close", () => this.closing.abort());
    // 'close' always follows; swallow so it can't crash the process.
    ws.on("error", () => {});
    this.sendList();
  }

  get closed(): AbortSignal {
    return this.closing.signal;
  }

  send<K extends keyof BirdsongEvents>(channel: K, payload: BirdsongEvents[K]): void {
    this.post({ type: "event", channel: channel as PlainEvent, payload });
  }

  confirm(question: Confirmation): Promise<boolean> {
    if (this.closed.aborted) return Promise.resolve(false);
    const id = ++this.lastQuestion;
    this.post({ type: "confirm", id, question });
    return new Promise((resolve) => this.questions.set(id, resolve));
  }

  close(): void {
    this.ws.terminate();
  }

  private post(message: HostMessage): void {
    if (this.ws.readyState === this.ws.OPEN) this.ws.send(JSON.stringify(message));
  }

  private receive(data: string): void {
    let message: WindowMessage;
    try {
      message = JSON.parse(data) as WindowMessage;
    } catch {
      return;
    }
    if (message.type === "call") void this.answer(message);
    if (message.type === "answer") {
      this.questions.get(message.id)?.(message.ok === true);
      this.questions.delete(message.id);
    }
  }

  private async answer({ id, channel, args }: Extract<WindowMessage, { type: "call" }>): Promise<void> {
    let reply: HostMessage;
    try {
      const values = args.map((arg) => linkValue.decode(arg));
      // Follow before loading, so no turn lands between the load and the first update.
      if (channel === "transcript:get") this.followed.add(String(values[0]));
      if (channel === "subagent:transcript") this.followed.add(`${values[0]}/${values[1]}`);
      const value = await this.deps.ipc.call(this, channel, values);
      reply = { type: "result", id, value: linkValue.encode(value) };
    } catch (error) {
      reply = { type: "failed", id, message: errorMessage(error) };
    }
    // The window takes its session from the list, so an answer never overtakes the change it made.
    this.sendList();
    this.post(reply);
  }

  private readonly onEvent: SessionEventListener = (channel, payload) => {
    switch (channel) {
      case "sessions:changed":
        this.listTimer ??= setTimeout(() => this.sendList(), LIST_THROTTLE_MS);
        return;
      case "transcript":
        if (this.followed.has(payload.sessionId)) this.turns.queue({ sessionId: payload.sessionId }, payload.turn);
        return;
      case "subagent:turn": {
        const { turn, ...key } = payload;
        if (this.followed.has(`${key.sessionId}/${key.subagentId}`)) this.turns.queue(key, turn);
        return;
      }
      case "transcript:reset":
        if (!this.followed.has(payload.sessionId) && this.view.activeTabId !== payload.sessionId) return;
        this.turns.forget(payload.sessionId);
        this.send(channel, payload);
        return;
      default:
        this.send(channel, payload);
    }
  };

  private sendList(): void {
    if (this.listTimer) clearTimeout(this.listTimer);
    this.listTimer = null;
    const delta = this.list.write(this.deps.sessions.list(this.view));
    if (delta) this.post({ type: "sessions", ...delta });
  }
}
