import type { ServerStatus } from "../requests/ServerStatus";
import { terminalQrCode } from "./terminalQrCode";

/** Show how other devices connect. The links hold the pairing token, so this is never for a log. */
export function printPairing({ access, remote }: ServerStatus): void {
  if (!access.remoteEnabled && !access.lanEnabled) {
    console.log("\nNo other device can connect yet. Turn on one of these, or both:");
    console.log("  birdsong-server tailscale on   from anywhere, over Tailscale");
    console.log("  birdsong-server local on       on the same network");
    return;
  }
  if (access.remoteEnabled) {
    console.log("\nOver Tailscale");
    if (remote.error) console.log(remote.error);
    if (remote.link && !remote.servedUrl && remote.serveCommand) {
      console.log(`First run this once, to let Tailscale reach the server:\n  ${remote.serveCommand}`);
    }
    if (remote.link) printLink(remote.link);
  }
  if (access.lanEnabled) {
    console.log("\nOn the local network");
    if (remote.lanError) console.log(remote.lanError);
    if (remote.lanLink) printLink(remote.lanLink);
  }
  if (remote.link || remote.lanLink) {
    console.log("\nScan a code with a phone or tablet, or paste its link into the app or Birdsong on another computer.");
    console.log("Anyone with a link can control your sessions. birdsong-server new-link replaces both.");
  }
}

function printLink(link: string): void {
  if (process.stdout.isTTY) console.log(terminalQrCode(link));
  console.log(link);
}
