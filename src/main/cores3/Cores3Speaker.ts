import type { PhoneVoiceServerMessage } from "../voice/phoneVoiceMessages";
import { adpcm } from "./adpcm";
import { cores3Packets } from "./cores3Packets";

type PlayMessage = Extract<PhoneVoiceServerMessage, { type: "play" }>;

/** One second at 24 kHz: covers a Bluetooth hiccup, and little is left to skip on an interruption. */
const MAX_UNPLAYED = 24_000;

/**
 * Speech is made faster than it plays, and the CoreS3 can hold only a few seconds of it. This keeps the
 * rest here and sends more as the CoreS3 reports how many samples it is done with (played or skipped).
 */
export class Cores3Speaker {
  private queue: (Int16Array | PlayMessage)[] = [];
  /** Samples sent and done with since the CoreS3 connected. */
  private sent = 0;
  private done = 0;
  private readonly encode = adpcm.encoder();
  private readonly samplesPerPacket: number;

  constructor(
    packetSize: number,
    private readonly out: { packet: (packet: Uint8Array) => void; json: (message: object) => void },
  ) {
    this.samplesPerPacket = (packetSize - 1 - adpcm.headerBytes) * 2;
  }

  /** "start" and "end" keep their place among the audio; "stop" skips everything waiting. */
  event(message: PlayMessage): void {
    if (message.event === "stop") {
      this.queue = [];
      return this.out.json(message);
    }
    this.queue.push(message);
    this.pump();
  }

  /** PCM16 24 kHz mono. */
  play(pcm: Uint8Array): void {
    // Copied, since a chunk may start at an odd address.
    const samples = new Int16Array(pcm.slice(0, pcm.byteLength & ~1).buffer);
    for (let at = 0; at < samples.length; at += this.samplesPerPacket) {
      this.queue.push(samples.subarray(at, at + this.samplesPerPacket));
    }
    this.pump();
  }

  /** The CoreS3's running total of samples it is done with. */
  consumed(samples: number): void {
    this.done = samples;
    this.pump();
  }

  clear(): void {
    this.queue = [];
  }

  private pump(): void {
    while (this.queue.length) {
      const next = this.queue[0]!;
      if (next instanceof Int16Array) {
        if (this.sent - this.done >= MAX_UNPLAYED) return;
        const block = this.encode(next);
        this.sent += (block.byteLength - adpcm.headerBytes) * 2;
        this.out.packet(cores3Packets.audio(block));
      } else {
        this.out.json(next);
      }
      this.queue.shift();
    }
  }
}
