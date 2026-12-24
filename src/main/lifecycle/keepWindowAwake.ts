import type { WebContents } from "electron";

const reasons = new WeakMap<WebContents, Set<string>>();

/** A hidden window may sleep, unless something here (such as call audio passing through it) needs it. */
export function keepWindowAwake(contents: WebContents, reason: "desktopVoice" | "cores3", on: boolean): void {
  if (contents.isDestroyed()) return;
  const held = reasons.get(contents) ?? new Set<string>();
  reasons.set(contents, held);
  if (on) held.add(reason);
  else held.delete(reason);
  contents.setBackgroundThrottling(held.size === 0);
}
