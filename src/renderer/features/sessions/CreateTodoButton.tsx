import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { useModalShortcut } from "../shortcuts/useModalShortcut";

/** New Session's Create as Todo: keeps the prompt in the new session without sending it to the agent. */
export function CreateTodoButton({ disabled, onCreate }: { disabled: boolean; onCreate: () => void }) {
  const { keys, tooltip } = useKeybindingHints()("createTodo", "Save the prompt without sending it");
  // While disabled the shortcut still belongs to this button, so its Enter never sends the prompt.
  useModalShortcut("createTodo", () => {
    if (!disabled) onCreate();
  });
  return (
    <button
      type="button"
      className="btn"
      aria-keyshortcuts={keys}
      data-tooltip={tooltip}
      disabled={disabled}
      onClick={onCreate}
    >
      Create as Todo
    </button>
  );
}
