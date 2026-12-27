import { useSyncExternalStore } from "react";
import { pathPrompt } from "./pathPrompt";
import { PathPromptDialog } from "./PathPromptDialog";

export function PathPromptHost() {
  const asked = useSyncExternalStore(pathPrompt.subscribe, pathPrompt.getSnapshot);
  return asked && <PathPromptDialog question={asked} onAnswer={asked.answer} />;
}
