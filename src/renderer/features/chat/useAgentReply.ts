import { useState } from "react";

/** Cards are keyed by request id. A successful answer stays disabled until the session replaces the card. */
export function useAgentReply<T>(send: (value: T) => Promise<boolean>) {
  const [busy, setBusy] = useState(false);
  const reply = async (value: T) => {
    if (busy) return;
    setBusy(true);
    const answered = await send(value).catch(() => false);
    if (!answered) setBusy(false);
  };
  return { busy, reply };
}
