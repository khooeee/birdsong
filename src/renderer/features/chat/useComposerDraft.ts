import { useEffect, useState } from "react";
import { composerDraftStore } from "./composerDraftStore";

const { drafts, seeds } = composerDraftStore;

/** Per-session composer text that does not lift into App (avoids transcript re-renders while typing). */
export function useComposerDraft(sessionId: string): [string, (text: string) => void] {
  const [draft, setDraft] = useState(() => drafts.get(sessionId) ?? "");

  useEffect(() => {
    setDraft(drafts.get(sessionId) ?? "");
    return seeds.subscribe((id) => {
      if (id === sessionId) setDraft(drafts.get(id) ?? "");
    });
  }, [sessionId]);

  return [
    draft,
    (text: string) => {
      if (text) drafts.set(sessionId, text);
      else drafts.delete(sessionId);
      setDraft(text);
    },
  ];
}
