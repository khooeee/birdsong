import { useEffect } from "react";
import { composerDraftStore } from "../chat/composerDraftStore";
import { remoteComputer } from "./remoteComputer";
import { useHostLink } from "./useHostLink";
import "./computers.css";

/** Says a remote window lost its connection while it keeps showing what it had. Main brings it up to date afterwards. */
export function HostLinkBanner() {
  const { state, message } = useHostLink();
  const connected = state === "connected";

  // Prompts typed meanwhile could not be saved there.
  useEffect(() => {
    if (connected) void composerDraftStore.flushAll();
  }, [connected]);

  if (connected) return null;
  return (
    <div className="host-link-banner" role="status">
      <span>Reconnecting to {remoteComputer}… {message}</span>
      <button type="button" className="btn" onClick={() => void window.birdsong.retryHostLink()}>Try Now</button>
    </div>
  );
}
