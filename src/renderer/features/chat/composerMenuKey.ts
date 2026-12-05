import type { KeyboardEvent } from "react";
import { isBareEscape } from "../shortcuts/isBareEscape";
import type { ComposerMenu } from "./ComposerMenu";

type MenuAction = Exclude<keyof ComposerMenu, "open">;

/** What a key does while a composer menu is open; null leaves it to the prompt. */
export function composerMenuKey(event: KeyboardEvent<HTMLTextAreaElement>): MenuAction | null {
  if (event.key === "ArrowDown") return "next";
  if (event.key === "ArrowUp") return "previous";
  if (event.key === "Tab" || (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing)) return "pick";
  if (isBareEscape(event)) return "dismiss";
  return null;
}
