import { LineIcon } from "./LineIcon";

export function HouseIcon({ className }: { className?: string }) {
  return (
    <LineIcon className={className}>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9.8V20h12V9.8" />
    </LineIcon>
  );
}
