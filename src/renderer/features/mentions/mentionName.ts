import type { MentionOption } from "./MentionOption";

/**
 * What a picked option inserts after `@`: a session's title, or a path relative to `cwd` (absolute
 * outside it), with a folder ending in "/".
 */
export function mentionName(option: MentionOption, cwd: string): string {
  if (option.kind === "session") return option.session.title;
  const { path, kind } = option.entry;
  const base = cwd.replace(/\/$/, "");
  const name = path === base ? "." : path.startsWith(`${base}/`) ? path.slice(base.length + 1) : path;
  return kind === "dir" && !name.endsWith("/") ? `${name}/` : name;
}
