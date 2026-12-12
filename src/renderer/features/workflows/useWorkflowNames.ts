import { useEffect, useState } from "react";

/** The names of the saved workflows; empty until they load. */
export function useWorkflowNames(): string[] {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void window.birdsong.getWorkflows().then(
      ({ workflows }) => { if (live) setNames(workflows.map(({ name }) => name)); },
      () => undefined,
    );
    return () => { live = false; };
  }, []);
  return names;
}
