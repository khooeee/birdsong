import type { TranscriptItem } from "../../../shared/transcript";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { TranscriptMessage } from "./TranscriptMessage";
import type { MessageSession } from "./useMessageSession";

/** A prompt the agent has not accepted yet, such as while a stopped agent starts again. It has no turn to act on. */
export function SendingMessage({ session, item }: { session: MessageSession; item: TranscriptItem }) {
  return (
    <div className="session-turn">
      <TranscriptMessage session={session} item={item} />
      <ThinkingIndicator label="Sending" />
    </div>
  );
}
