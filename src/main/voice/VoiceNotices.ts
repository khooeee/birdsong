import { appendVoiceLog } from "./appendVoiceLog";

const QUIET_MS = 1000;
const MAX_QUEUED = 10;
/** A notice waiting this long stops waiting for the user to fall silent (noise can hold speech detection on for minutes). */
const MAX_WAIT_MS = 30_000;

/** Queue of announcements, delivered together once the conversation has been quiet a moment. */
export class VoiceNotices {
  /** Marks injected text so the model never mistakes it for the user (see voiceInstructions.md). */
  static readonly HEADER = "[birdsong notice: not from the user]";

  private queue: string[] = [];
  /** When the queue last became non-empty. */
  private since = 0;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    /** Voice can speak at all; when false the queue is dropped. */
    private readonly isActive: () => boolean,
    /**
     * True when no response is in flight and the voice is not speaking, and, unless `overdue`, nobody is speaking
     * and it has been quiet for `quietMs`.
     */
    private readonly isQuiet: (quietMs: number, overdue: boolean) => boolean,
    private readonly deliver: (text: string) => void,
  ) {}

  push(text: string): void {
    if (!this.isActive()) return;
    if (!this.queue.length) this.since = Date.now();
    this.queue.push(text);
    if (this.queue.length > MAX_QUEUED) this.queue.splice(0, this.queue.length - MAX_QUEUED);
    this.schedule();
  }

  /** Conversation state changed; check again after the quiet window. */
  poke(): void {
    if (this.queue.length) this.schedule();
  }

  /** Hand the queued notices to a tool result instead of announcing them. */
  take(): string[] {
    const items = this.queue;
    this.clear();
    return items;
  }

  clear(): void {
    this.queue = [];
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, QUIET_MS);
  }

  private flush(): void {
    if (!this.queue.length) return;
    if (!this.isActive()) {
      this.queue = [];
      return;
    }
    const waited = Date.now() - this.since;
    const overdue = waited >= MAX_WAIT_MS;
    if (!this.isQuiet(QUIET_MS, overdue)) {
      this.schedule();
      return;
    }
    if (overdue && !this.isQuiet(QUIET_MS, false)) appendVoiceLog("state", { noticeWaitedSeconds: Math.round(waited / 1000) });
    const items = this.queue.splice(0);
    this.deliver(`${VoiceNotices.HEADER} Tell the user briefly, then stop.\n\n${items.join("\n\n")}`);
  }
}
