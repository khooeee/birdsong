import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { WorkingFolder } from "../../../shared/workingFolder";
import type { ComposerMenu } from "../chat/ComposerMenu";
import { placeCaret } from "../chat/placeCaret";
import { useExplorerState } from "../explorer/useExplorerState";
import { toPathEntry } from "../goToFile/toPathEntry";
import { usePathEntries } from "../goToFile/usePathEntries";
import { insertMention } from "./insertMention";
import { mentionName } from "./mentionName";
import type { MentionOption } from "./MentionOption";
import { mentionQuery } from "./mentionQuery";
import type { MentionSource } from "./MentionSource";
import { rankMentions } from "./rankMentions";

const NO_FOLDERS: readonly WorkingFolder[] = [];

interface Options {
  draft: string;
  caret: number;
  /** No source, no mentions (the New Session prompt, shell commands). */
  source: MentionSource | undefined;
  onDraftChange: (text: string) => void;
  promptRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * The `@` menu while the caret is in a mention: files and folders of the session (re-read each time a
 * mention starts) and other sessions. Picking one replaces the typed mention with its `@` token.
 */
export function useMentionMenu({ draft, caret, source, onDraftChange, promptRef }: Options): ComposerMenu & {
  options: MentionOption[];
  activeIndex: number;
  pickAt: (index: number) => void;
} {
  const at = source ? mentionQuery(draft, Math.min(caret, draft.length)) : null;
  const typing = at !== null;
  const sessionId = source?.sessionId ?? "";
  const folders = source?.folders ?? NO_FOLDERS;
  const { entries } = usePathEntries(sessionId, typing, folders);
  const { openFiles } = useExplorerState(sessionId);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const typed = at?.query ?? "";
  // Ranking a big project is the slow part; typing stays ahead of it.
  const query = useDeferredValue(typed);
  const others = useMemo(() => source?.sessions.filter((session) => session.id !== sessionId) ?? [], [source, sessionId]);
  const tabs = useMemo(() => {
    const roots = folders.map((folder) => folder.path);
    return openFiles.map((path) => toPathEntry(path, "file", roots));
  }, [openFiles, folders]);
  const options = useMemo(
    () => (typing ? rankMentions(entries, tabs, others, query) : []),
    [typing, entries, tabs, others, query],
  );
  const index = Math.min(activeIndex, options.length - 1);
  const latest = useRef({ options, index, at, draft, source, onDraftChange });
  latest.current = { options, index, at, draft, source, onDraftChange };

  useEffect(() => setActiveIndex(0), [query, at?.start]);
  useEffect(() => {
    if (!typing) setDismissedAt(null);
  }, [typing]);

  const pickOption = useCallback((option: MentionOption | undefined) => {
    const { at: mention, draft: text, source: from, onDraftChange: change } = latest.current;
    if (!option || !mention || !from) return;
    const next = insertMention(text, mention, mentionName(option, from.cwd));
    change(next.value);
    placeCaret(promptRef, next.cursor);
  }, [promptRef]);
  const pickAt = useCallback((at: number) => pickOption(latest.current.options[at]), [pickOption]);

  const step = (delta: number) => {
    const count = latest.current.options.length;
    if (count > 0) setActiveIndex((prev) => (Math.min(prev, count - 1) + delta + count) % count);
  };
  return {
    open: typing && dismissedAt !== at.start && options.length > 0,
    options,
    activeIndex: index,
    pickAt,
    next: () => step(1),
    previous: () => step(-1),
    // The list can trail fast typing; Enter then takes the best match for what is typed.
    pick: () => pickOption(query === typed ? options[index] : rankMentions(entries, tabs, others, typed)[0]),
    dismiss: () => setDismissedAt(at?.start ?? null),
  };
}
