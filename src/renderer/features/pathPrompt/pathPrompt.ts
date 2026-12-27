import { listenerSet } from "../../../shared/listenerSet";

export type PathQuestion = {
  title: string;
  label: string;
  /** Text to start from. */
  value: string;
  /** The primary button. */
  action: string;
};

type Asked = PathQuestion & { answer: (path: string | null) => void };

let asked: Asked | null = null;
const listeners = listenerSet();

function set(next: Asked | null): void {
  asked = next;
  listeners.notify();
}

/** Asks for a path as text, where a native dialog can't see the files. `PathPromptHost` shows it. */
export const pathPrompt = {
  subscribe: listeners.subscribe,

  getSnapshot(): Asked | null {
    return asked;
  },

  /** Null when cancelled. */
  ask(question: PathQuestion): Promise<string | null> {
    asked?.answer(null);
    return new Promise((resolve) => {
      set({
        ...question,
        answer: (path) => {
          set(null);
          resolve(path);
        },
      });
    });
  },
};
