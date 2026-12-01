import type { ReactNode } from "react";
import { CheckIcon } from "./CheckIcon";
import { EventActionButton } from "./EventActionButton";
import { useFlash } from "./useFlash";

type Props = {
  label: string;
  doneLabel: string;
  errorLabel: string;
  icon: ReactNode;
  /** The action; resolving `false` means the user backed out, so nothing flashes. */
  run: () => Promise<unknown>;
};

/** Event action that runs `run`, then briefly shows a check when it succeeds or an error state when it throws. */
export function FlashActionButton({ label, doneLabel, errorLabel, icon, run }: Props) {
  const [result, flash] = useFlash<"done" | "error">();

  const onAction = async () => {
    try {
      if ((await run()) !== false) flash("done");
    } catch (err) {
      console.error(err);
      flash("error");
    }
  };

  return (
    <EventActionButton
      label={result === "done" ? doneLabel : result === "error" ? errorLabel : label}
      className={result === "done" ? "copied" : (result ?? undefined)}
      onAction={() => void onAction()}
    >
      {result === "done" ? <CheckIcon /> : icon}
    </EventActionButton>
  );
}
