import { LineIcon } from "../icons/LineIcon";

/** A gauge: the More menu's Usage item. */
export function UsageIcon() {
  return (
    <LineIcon size={16}>
      <path d="M4.5 18a9 9 0 1 1 15 0" />
      <path d="m12 14 4-5" />
      <circle cx="12" cy="14" r="1.25" />
    </LineIcon>
  );
}
