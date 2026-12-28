import qrcode from "qrcode-generator";

/** Blank modules around the code; scanners need four. */
const QUIET_ZONE = 4;
const BLACK_ON_WHITE = "\x1b[38;5;16;48;5;231m";
const RESET = "\x1b[0m";

/** `text` as a QR code of half blocks, two rows to a line. Black on white whatever the terminal's theme. */
export function terminalQrCode(text: string): string {
  const qr = qrcode(0, "L");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const dark = (row: number, col: number) => row >= 0 && col >= 0 && row < count && col < count && qr.isDark(row, col);
  const lines: string[] = [];
  for (let row = -QUIET_ZONE; row < count + QUIET_ZONE; row += 2) {
    let line = "";
    for (let col = -QUIET_ZONE; col < count + QUIET_ZONE; col++) {
      const top = dark(row, col);
      const bottom = dark(row + 1, col);
      line += top && bottom ? "█" : top ? "▀" : bottom ? "▄" : " ";
    }
    lines.push(`${BLACK_ON_WHITE}${line}${RESET}`);
  }
  return lines.join("\n");
}
