import { sendWindowEvent } from "./sendWindowEvent";

/** Ask the prompt to take focus. */
export function requestPromptFocus(): void {
  sendWindowEvent("birdsong:focus-prompt");
}
