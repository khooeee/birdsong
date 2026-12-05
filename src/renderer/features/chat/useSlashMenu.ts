import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { SlashCommand } from "../../../shared/session";
import type { ComposerMenu } from "./ComposerMenu";
import { filterSlashCommands } from "./filterSlashCommands";
import { placeCaret } from "./placeCaret";
import { slashQuery } from "./slashQuery";

/** The slash-command list shown while the whole draft is one `/` token. */
export function useSlashMenu(
  draft: string,
  commands: SlashCommand[],
  onDraftChange: (text: string) => void,
  promptRef: RefObject<HTMLTextAreaElement | null>,
): ComposerMenu & { matches: SlashCommand[]; activeIndex: number; pickCommand: (command: SlashCommand) => void } {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const query = slashQuery(draft);
  const matches = useMemo(() => (query == null ? [] : filterSlashCommands(commands, query)), [commands, query]);
  const listRef = useRef(matches);
  listRef.current = matches;

  useEffect(() => {
    setActiveIndex(0);
    setDismissed(false);
  }, [query]);

  const pickCommand = (command: SlashCommand) => {
    const next = `${command.name.startsWith("/") ? command.name : `/${command.name}`} `;
    onDraftChange(next);
    placeCaret(promptRef, next.length);
  };

  const count = () => listRef.current.length;
  return {
    open: !dismissed && matches.length > 0,
    matches,
    activeIndex,
    pickCommand,
    next: () => setActiveIndex((i) => (i + 1) % count()),
    previous: () => setActiveIndex((i) => (i - 1 + count()) % count()),
    pick: () => {
      const command = listRef.current[activeIndex];
      if (command) pickCommand(command);
    },
    dismiss: () => setDismissed(true),
  };
}
