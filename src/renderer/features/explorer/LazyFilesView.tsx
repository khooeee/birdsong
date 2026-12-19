import { lazy, Suspense } from "react";
import type { Session } from "../../../shared/session";

const FilesView = lazy(() => import("./FilesView").then((module) => ({ default: module.FilesView })));

/** Files mode, loaded the first time that view opens. */
export function LazyFilesView({ session }: { session: Session | null }) {
  return (
    <Suspense fallback={null}>
      <FilesView session={session} />
    </Suspense>
  );
}
