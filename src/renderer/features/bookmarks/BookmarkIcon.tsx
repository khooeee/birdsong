import { LineIcon } from "../icons/LineIcon";

export function BookmarkIcon({ filled = false }: { filled?: boolean }) {
  return (
    <LineIcon fill={filled ? "currentColor" : "none"}>
      <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z" />
    </LineIcon>
  );
}
