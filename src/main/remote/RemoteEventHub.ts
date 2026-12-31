import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { TranscriptTurn } from "../../shared/transcript";
import { githubHosts } from "../github/githubHosts";
import type { SessionEventListener } from "../sessions/SessionEventListener";
import type { SessionManager } from "../sessions/SessionManager";
import { AgentUpdateStreams } from "./AgentUpdateStreams";
import { remoteKeybindings } from "./remoteKeybindings";
import { remoteSessionList } from "./remoteSessionList";
import { toRemoteTurn } from "./toRemoteTurn";
import { SseStream } from "./SseStream";
import { SystemLoadStreams } from "./SystemLoadStreams";
import { TurnDetailHub } from "./TurnDetailHub";

/** Rail updates come in bursts (status, usage, bumps); one per window is plenty for a phone. */
const LIST_THROTTLE_MS = 300;
/** Streaming turns resend the whole turn per chunk; coalesce to the newest. */
const TURN_THROTTLE_MS = 150;
/** Turns sent when a transcript stream opens. */
const RESET_TURNS = 50;

/** Fans session list and transcript updates out to iOS event streams, slimmed and throttled. */
export class RemoteEventHub {
  readonly turnDetails: TurnDetailHub;
  readonly agentUpdates = new AgentUpdateStreams();
  private listStreams = new Set<SseStream>();
  private readonly systemLoad: SystemLoadStreams;
  private transcriptStreams = new Map<string, Set<SseStream>>();
  private pendingTurns = new Map<string, Map<string, TranscriptTurn>>();
  private listTimer: NodeJS.Timeout | null = null;
  private turnTimers = new Map<string, NodeJS.Timeout>();

  constructor(private sessions: SessionManager) {
    this.turnDetails = new TurnDetailHub(sessions);
    this.systemLoad = new SystemLoadStreams(() => sessions.systemLoad.read());
    sessions.subscribe(this.onEvent);
  }

  /** `GET /events`: the rail now, then on every change. */
  openList(req: IncomingMessage, res: ServerResponse): void {
    const stream = new SseStream(req, res, () => {
      this.listStreams.delete(stream);
      this.systemLoad.remove(stream);
    });
    this.listStreams.add(stream);
    this.sendSnoozeTypes([stream]);
    this.sendGithubHosts([stream]);
    stream.send("sessions", remoteSessionList(this.sessions.list()));
    this.sendKeybindings([stream]);
    this.systemLoad.add(stream);
  }

  /** `GET /sessions/:id/events`: recent turns now (or from `aroundTurnId` if older), then each turn as it streams. */
  async openTranscript(
    sessionId: string,
    req: IncomingMessage,
    res: ServerResponse,
    aroundTurnId?: string,
  ): Promise<void> {
    const streams = this.transcriptStreams.get(sessionId) ?? new Set<SseStream>();
    const stream = new SseStream(req, res, () => {
      streams.delete(stream);
      if (streams.size === 0) this.transcriptStreams.delete(sessionId);
    });
    // Join before loading so no turn lands between the load and the reset.
    streams.add(stream);
    this.transcriptStreams.set(sessionId, streams);
    try {
      const turns = await this.sessions.getTranscript(sessionId);
      const visible = sliceTurnsForReset(turns, aroundTurnId);
      stream.send("reset", { sessionId, turns: visible.map(toRemoteTurn) });
    } catch (error) {
      console.warn(`[remote] transcript ${sessionId} failed:`, error);
      stream.close();
      return;
    }
    try {
      stream.send("draft", await this.sessions.composerDrafts.read(sessionId));
    } catch (error) {
      console.warn("[remote] Could not read composer draft:", error);
    }
    try {
      stream.send("bookmarks", await this.sessions.bookmarks.read(sessionId));
    } catch (error) {
      console.warn("[remote] Could not read session bookmarks:", error);
    }
  }

  closeAll(): void {
    for (const stream of this.listStreams) stream.close();
    for (const streams of this.transcriptStreams.values()) for (const stream of streams) stream.close();
    this.turnDetails.closeAll();
    this.agentUpdates.closeAll();
  }

  private readonly onEvent: SessionEventListener = (channel, payload) => {
    if (channel === "snoozeTypes:changed") this.sendSnoozeTypes(this.listStreams);
    if (channel === "githubHosts:changed") this.sendGithubHosts(this.listStreams);
    if (channel === "sessions:changed") this.queueList();
    if (channel === "keybindings:changed" && this.listStreams.size) {
      this.sendKeybindings(this.listStreams);
    }
    if (channel === "composerDraft:changed") {
      const { sessionId, draft } = payload;
      this.broadcast(sessionId, "draft", draft);
    }
    if (channel === "bookmarks:changed") {
      const { sessionId, snapshot } = payload;
      this.broadcast(sessionId, "bookmarks", snapshot);
    }
    if (channel === "transcript") {
      const { sessionId, turn } = payload;
      this.queueTurn(sessionId, turn);
    }
    if (channel === "transcript:reset") {
      const { sessionId, turns } = payload;
      this.pendingTurns.delete(sessionId);
      this.broadcast(sessionId, "reset", { sessionId, turns: turns.slice(-RESET_TURNS).map(toRemoteTurn) });
    }
  };

  private sendSnoozeTypes(streams: Iterable<SseStream>): void {
    const types = enabledSnoozeTypes(this.sessions.getSettings().snoozeTypes);
    for (const stream of streams) stream.send("snoozeTypes", types);
  }

  /** Phones offer snoozes only on links to these servers. */
  private sendGithubHosts(streams: Iterable<SseStream>): void {
    for (const stream of streams) stream.send("githubHosts", githubHosts.list());
  }

  private sendKeybindings(streams: Iterable<SseStream>): void {
    const overrides = this.sessions.getSettings().keybindings;
    const android = remoteKeybindings(overrides, "daylight");
    const ios = remoteKeybindings(overrides, "ios");
    for (const stream of streams) {
      stream.send("keybindings", android);
      stream.send("iosKeybindings", ios);
    }
  }

  private queueList(): void {
    if (this.listStreams.size === 0 || this.listTimer) return;
    this.listTimer = setTimeout(() => {
      this.listTimer = null;
      const list = remoteSessionList(this.sessions.list());
      for (const stream of this.listStreams) stream.send("sessions", list);
    }, LIST_THROTTLE_MS);
  }

  private queueTurn(sessionId: string, turn: TranscriptTurn): void {
    if (!this.transcriptStreams.has(sessionId)) return;
    const pending = this.pendingTurns.get(sessionId) ?? new Map<string, TranscriptTurn>();
    pending.set(turn.id, turn);
    this.pendingTurns.set(sessionId, pending);
    // A finished turn goes out now so the phone never shows a stale "running".
    if (turn.status !== "running") return this.flushTurns(sessionId);
    if (this.turnTimers.has(sessionId)) return;
    this.turnTimers.set(sessionId, setTimeout(() => this.flushTurns(sessionId), TURN_THROTTLE_MS));
  }

  private flushTurns(sessionId: string): void {
    clearTimeout(this.turnTimers.get(sessionId));
    this.turnTimers.delete(sessionId);
    const pending = this.pendingTurns.get(sessionId);
    this.pendingTurns.delete(sessionId);
    for (const turn of pending?.values() ?? []) {
      this.broadcast(sessionId, "turn", { sessionId, turn: toRemoteTurn(turn) });
    }
  }

  private broadcast(sessionId: string, event: string, payload: unknown): void {
    for (const stream of this.transcriptStreams.get(sessionId) ?? []) stream.send(event, payload);
  }
}

/** Include at least the last RESET_TURNS turns, or back to just before `aroundTurnId` if older. */
function sliceTurnsForReset(turns: TranscriptTurn[], aroundTurnId?: string): TranscriptTurn[] {
  if (aroundTurnId) {
    const index = turns.findIndex((turn) => turn.id === aroundTurnId);
    if (index >= 0 && index < turns.length - RESET_TURNS) {
      return turns.slice(Math.max(0, index - 10));
    }
  }
  return turns.slice(-RESET_TURNS);
}
