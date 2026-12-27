import { LineIcon } from "../icons/LineIcon";

/** A monitor on a stand. */
export function ComputerIcon() {
  return (
    <LineIcon size={16}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </LineIcon>
  );
}
