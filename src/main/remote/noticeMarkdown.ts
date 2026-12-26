import { splitAtLink } from "../../shared/splitAtLink";
import type { TranscriptItem } from "../../shared/transcript";

/** A notice as the markdown phones show, with its pull request or issue as a link. */
export function noticeMarkdown(notice: TranscriptItem): string {
  const parts = splitAtLink(notice);
  return parts ? `${parts.before}[${parts.link.label}](${parts.link.url})${parts.after}` : notice.text;
}
