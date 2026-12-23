import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "birdsong:new-session-prompt";

/** The New Session prompt. It outlives the dialog and restarts until `clearSavedPrompt`, once a session has it. */
export function useNewSessionPrompt() {
  const [prompt, setPrompt] = useState(readSavedPrompt);

  // Saved from an effect, so an image paste that finishes after the dialog is gone can't bring back a sent prompt.
  useEffect(() => writeSavedPrompt(prompt), [prompt]);

  const clearSavedPrompt = useCallback(() => writeSavedPrompt(""), []);

  return { prompt, setPrompt, clearSavedPrompt };
}

function readSavedPrompt(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch (error) {
    console.warn("Could not read the new session prompt:", error);
    return "";
  }
}

function writeSavedPrompt(prompt: string): void {
  try {
    if (prompt) localStorage.setItem(STORAGE_KEY, prompt);
    else localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Could not save the new session prompt:", error);
  }
}
