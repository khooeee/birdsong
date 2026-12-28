import type { HostAddress } from "./HostAddress";

/** How a connection failed: the other computer's HTTP answer, or an error on the way there. Null when it just ended. */
export type LinkRefusal = { status: number } | { error: Error } | null;

/** Why a remote window can't connect, in words that say what to do about it. */
export function linkFailure(name: string, address: HostAddress, reason: LinkRefusal): string {
  if (reason && "status" in reason) {
    const { status } = reason;
    if (status === 401) return `The pairing link no longer works. Copy a new one from Settings → Mobile on ${name}, or run birdsong-server pair there, then connect again.`;
    if (status === 403) return `${name} doesn't allow other devices. Turn that on in Settings → Mobile on ${name}, or with birdsong-server tailscale on or local on.`;
    if (status === 404) return `${name} runs an older Birdsong. Update Birdsong on ${name}.`;
    if (status === 502) return `Birdsong isn't running on ${name}.`;
  }
  const detail = reason && "error" in reason && /certificate/i.test(reason.error.message)
    ? "Its certificate changed, so copy a new pairing link from Settings → Mobile or birdsong-server pair there."
    : address.certificate
      ? "Check that both computers are on the same network and Birdsong is running there."
      : "Check that Tailscale is on for both computers and Birdsong is running there.";
  return `Can't reach ${name}. ${detail}`;
}
