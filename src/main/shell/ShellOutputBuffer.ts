/** Keep this much of a command's output: the tail, where errors and summaries land. */
const MAX_CHARS = 64_000;

/** ANSI escapes: CSI (colors, cursor moves), OSC (titles, links) and two-byte sequences. */
const ANSI = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g;

/** A running command's output as plain text: no color codes, progress redraws collapsed, only the tail kept. */
export class ShellOutputBuffer {
  private raw = "";
  private dropped = false;

  append(chunk: string): void {
    this.raw += chunk;
    // Room to spare, so stripped escapes and redrawn lines still leave a full tail.
    if (this.raw.length <= MAX_CHARS * 2) return;
    this.raw = this.raw.slice(-MAX_CHARS * 2);
    this.dropped = true;
  }

  text(): string {
    const lines = this.raw.replace(ANSI, "").replace(/\r\n/g, "\n").split("\n");
    // A bare carriage return redraws its line, as progress bars do: keep what was drawn last.
    let text = lines.map((line) => {
      const drawn = line.replace(/\r+$/, "");
      return drawn.slice(drawn.lastIndexOf("\r") + 1);
    }).join("\n").trimEnd();
    if (!this.dropped && text.length <= MAX_CHARS) return text;
    text = text.slice(-MAX_CHARS);
    return `… earlier output dropped\n${text.slice(text.indexOf("\n") + 1)}`;
  }
}
