import { PathPromptHost } from "../pathPrompt/PathPromptHost";
import { HostLinkBanner } from "./HostLinkBanner";

/** What a remote window shows on top of the app. */
export function RemoteWindowLayer() {
  return (
    <>
      <HostLinkBanner />
      <PathPromptHost />
    </>
  );
}
