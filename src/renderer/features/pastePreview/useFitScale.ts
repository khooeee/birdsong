import { useLayoutEffect, useState, type RefObject } from "react";

/** The scale that fits an image of this size inside the stage, never enlarging it. Tracks stage resizes. */
export function useFitScale(stageRef: RefObject<HTMLElement | null>, width: number, height: number): number {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => setBox({ width: stage.clientWidth, height: stage.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  if (!box || !width || !height) return 1;
  return Math.min(1, box.width / width, box.height / height);
}
