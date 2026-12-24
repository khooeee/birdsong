import type { WebContents } from "electron";
import type { Cores3Command } from "../../shared/cores3Command";
import type { Cores3Event } from "../../shared/cores3Event";
import type { Cores3Status } from "../../shared/cores3Status";
import { isRecord } from "../../shared/isRecord";
import { keepWindowAwake } from "../lifecycle/keepWindowAwake";
import { KeepAwake } from "../remote/KeepAwake";
import { adpcm } from "./adpcm";
import { Cores3Channel } from "./Cores3Channel";
import { cores3Packets } from "./cores3Packets";
import { Cores3Scan } from "./Cores3Scan";
import { Cores3Speaker } from "./Cores3Speaker";

/** Matches `kProtocolVersion` in `cores3/src/VoiceLink.cpp`; raise both when the messages change. */
const PROTOCOL_VERSION = 1;
/**
 * Used until the CoreS3 reports how large its packets can be. The greeting must fit in one: macOS starts
 * pairing only for a write that gets a reply, and the CoreS3 ignores the others until then.
 */
const FIRST_PACKET_SIZE = 64;

const SCAN_MS = 10_000;
const SCAN_AGAIN_MS = 20_000;
const RECONNECT_MS = 2_000;
const PAIR_SCAN_MS = 30_000;
const GREETING_MS = 15_000;
/** Time to read the code on the CoreS3 and type it on the Mac. */
const PAIR_CODE_MS = 60_000;

const NOT_FOUND = "No CoreS3 found. Check that it is on, nearby and running the Bluetooth software (cores3/flash.sh).";
const NO_BLUETOOTH = "Couldn’t use Bluetooth. Turn it on, and allow Birdsong in System Settings → Privacy & Security → Bluetooth.";
const NOT_PAIRED = "Pairing didn’t finish. If this CoreS3 was paired before, remove Birdsong CoreS3 in System Settings → Bluetooth, then try again.";
const OUTDATED = "The CoreS3’s software doesn’t match this version of Birdsong. Run cores3/flash.sh to update it.";

type Deps = {
  deviceId: () => string;
  saveDeviceId: (id: string) => Promise<unknown>;
  startCall: (channel: Cores3Channel) => void;
  onStatus: (status: Cores3Status) => void;
};

/**
 * Keeps this Mac connected to its paired CoreS3. The window owns the Bluetooth connection, because
 * Chromium's Web Bluetooth lives there; this decides when to connect and speaks the CoreS3's protocol.
 */
export class Cores3Link {
  private readonly scan = new Cores3Scan();
  private readonly keepAwake = new KeepAwake();
  private contents: WebContents | null = null;
  private attempt = 0;
  private state: Cores3Status["state"] = "off";
  private error: string | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private packetSize = FIRST_PACKET_SIZE;
  private speaker: Cores3Speaker | null = null;
  private call: Cores3Channel | null = null;
  private read: (packet: Uint8Array) => void = () => {};

  constructor(private readonly deps: Deps) {}

  status(): Cores3Status {
    return {
      supported: process.platform === "darwin",
      paired: this.deps.deviceId() !== "",
      state: this.state,
      error: this.error,
    };
  }

  handle(contents: WebContents, event: Cores3Event): void {
    if (event.type === "ready") {
      this.drop();
      this.contents = contents;
      this.scan.attach(contents);
      return this.searchIfPaired();
    }
    if (contents !== this.contents || event.attempt !== this.attempt) return;
    if (event.type === "open") this.greet();
    else if (event.type === "packet") this.read(event.packet);
    else this.closed(event.error);
  }

  pair(): void {
    this.drop();
    this.error = null;
    this.connect("pairing");
  }

  async forget(): Promise<void> {
    this.drop();
    this.error = null;
    await this.deps.saveDeviceId("");
    this.setState("off");
  }

  stop(): void {
    this.drop();
    this.state = "off";
  }

  private searchIfPaired(): void {
    if (this.status().supported && this.deps.deviceId()) this.connect("searching");
    else this.setState("off");
  }

  private connect(state: "pairing" | "searching"): void {
    const { contents } = this;
    if (!contents || contents.isDestroyed()) return;
    const attempt = ++this.attempt;
    this.setState(state);
    this.scan.begin(state === "pairing" ? "" : this.deps.deviceId());
    this.after(state === "pairing" ? PAIR_SCAN_MS : SCAN_MS, () => this.closed());
    // Chromium scans only right after a click. This counts as one, so Birdsong can reconnect on its own.
    void contents.executeJavaScript("undefined", true).catch(() => undefined).then(() => {
      if (attempt === this.attempt) this.command({ type: "connect", attempt });
    });
  }

  /** The first write makes macOS ask for the code on the CoreS3's screen, when they aren't paired yet. */
  private greet(): void {
    this.after(this.state === "pairing" ? PAIR_CODE_MS : GREETING_MS, () => this.closed());
    this.packetSize = FIRST_PACKET_SIZE;
    this.read = cores3Packets.reader({
      json: (message) => this.receive(message),
      audio: (block) => {
        const samples = adpcm.decode(block);
        this.call?.receiveAudio(new Uint8Array(samples.buffer));
      },
    });
    this.sendJson({ type: "hello", version: PROTOCOL_VERSION });
  }

  private receive(message: unknown): void {
    if (!isRecord(message)) return;
    if (message.type === "ready") return this.greeted(message);
    if (!this.speaker) return;
    if (message.type === "consumed" && typeof message.frames === "number") this.speaker.consumed(message.frames);
    else if (message.type === "call") this.startCall(this.speaker);
    else if (message.type === "stop") this.call?.hangUp();
    else this.call?.receive(message);
  }

  private greeted({ version, packet }: Record<string, unknown>): void {
    if (this.speaker) return;
    if (version !== PROTOCOL_VERSION || typeof packet !== "number" || packet < FIRST_PACKET_SIZE) {
      this.error = OUTDATED;
      return this.closed();
    }
    clearTimeout(this.timer);
    this.packetSize = packet;
    this.speaker = new Cores3Speaker(packet, {
      packet: (bytes) => this.write(bytes),
      json: (value) => this.sendJson(value),
    });
    this.error = null;
    this.keepAwake.set(true);
    if (this.state === "pairing") {
      void this.deps.saveDeviceId(this.scan.foundId).then(() => this.setState(this.state)).catch(console.error);
    }
    this.setState("connected");
  }

  private startCall(speaker: Cores3Speaker): void {
    this.call?.hangUp();
    const call: Cores3Channel = new Cores3Channel(speaker, (message) => this.sendJson(message), () => {
      if (this.call !== call) return;
      this.call = null;
      this.holdWindow(false);
    });
    this.call = call;
    this.holdWindow(true);
    this.deps.startCall(call);
  }

  /** The connection ended or never opened: explain a failed pairing, otherwise keep looking. */
  private closed(bluetoothError?: string): void {
    const { state } = this;
    const found = this.scan.foundId !== "";
    this.drop();
    if (state === "pairing") {
      this.error ??= found ? NOT_PAIRED : bluetoothError ? `${NO_BLUETOOTH} (${bluetoothError})` : NOT_FOUND;
      this.setState("off");
    }
    if (!this.deps.deviceId()) return this.setState("off");
    if (state !== "pairing") this.setState("searching");
    this.after(state === "connected" ? RECONNECT_MS : SCAN_AGAIN_MS, () => this.searchIfPaired());
  }

  /** Ends the current connection or attempt; anything it still reports is ignored. */
  private drop(): void {
    this.attempt += 1;
    clearTimeout(this.timer);
    this.scan.cancel();
    this.command({ type: "disconnect" });
    this.call?.hangUp();
    this.speaker = null;
    this.read = () => {};
    this.keepAwake.set(false);
  }

  /** Call audio passes through the window, even while it is hidden. */
  private holdWindow(on: boolean): void {
    if (this.contents) keepWindowAwake(this.contents, "cores3", on);
  }

  private sendJson(message: object): void {
    for (const packet of cores3Packets.json(message, this.packetSize)) this.write(packet);
  }

  private write(packet: Uint8Array): void {
    this.command({ type: "write", attempt: this.attempt, packet });
  }

  private command(command: Cores3Command): void {
    if (this.contents && !this.contents.isDestroyed()) this.contents.send("cores3:command", command);
  }

  private after(ms: number, run: () => void): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(run, ms);
  }

  private setState(state: Cores3Status["state"]): void {
    this.state = state;
    this.deps.onStatus(this.status());
  }
}
