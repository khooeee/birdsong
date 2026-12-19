import { lazy, Suspense } from "react";
import type { Session } from "../../../shared/session";

const DiffView = lazy(() => import("./DiffView").then((module) => ({ default: module.DiffView })));

/** Diff mode, loaded the first time that view opens. */
export function LazyDiffView({ session }: { session: Session | null }) {
  return (
    <Suspense fallback={null}>
      <DiffView session={session} />
    </Suspense>
  );
}
