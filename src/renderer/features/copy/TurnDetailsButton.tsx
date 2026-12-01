import { LineIcon } from "../icons/LineIcon";
import { EventActionButton } from "./EventActionButton";

/** Opens / toggles turn details (right rail) for a transcript message. */
export function TurnDetailsButton({ onToggle }: { onToggle: () => void }) {
  return (
    <EventActionButton label="Turn Details" onAction={onToggle}>
      <ChevronRightIcon />
    </EventActionButton>
  );
}

function ChevronRightIcon() {
  return (
    <LineIcon>
      <path d="m9 18 6-6-6-6" />
    </LineIcon>
  );
}
