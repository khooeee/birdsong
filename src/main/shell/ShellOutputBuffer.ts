import { plainOutputTail } from "./plainOutputTail";

/** Raw output to keep: room to spare, so stripped escapes and redrawn lines still leave a full tail. */
const MAX_RAW = 128_000;

/** A running command's output as plain text, only the tail kept. */
export class ShellOutputBuffer {
  private raw = "";
  private dropped = false;

  append(chunk: string): void {
    this.raw += chunk;
    if (this.raw.length <= MAX_RAW) return;
    this.raw = this.raw.slice(-MAX_RAW);
    this.dropped = true;
  }

  text(): string {
    return plainOutputTail(this.raw, this.dropped);
  }
}
