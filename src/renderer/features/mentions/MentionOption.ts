import type { Session } from "../../../shared/session";
import type { PathEntry } from "../goToFile/PathEntry";

/** One row of the `@` menu; `positions` are the characters the query matched in its label or title. */
export type MentionOption =
  | { kind: "path"; entry: PathEntry; positions: readonly number[] }
  | { kind: "session"; session: Session; positions: readonly number[] };
