import { lazy, Suspense } from "react";

const SettingsModal = lazy(() => import("./SettingsModal").then((module) => ({ default: module.SettingsModal })));

/** Settings, loaded the first time the dialog opens. */
export function LazySettingsModal({
  onClose,
  initialSection,
}: {
  onClose: () => void;
  initialSection?: string;
}) {
  return (
    <Suspense fallback={null}>
      <SettingsModal onClose={onClose} initialSection={initialSection} />
    </Suspense>
  );
}
