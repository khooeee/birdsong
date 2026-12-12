/** Discrete zoom steps for the image viewer. Fit can land between these. */
const steps = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
const min = steps[0];
const max = steps[steps.length - 1];
const epsilon = 1e-6;

export const zoomScale = {
  atMin: (scale: number) => scale <= min + epsilon,
  atMax: (scale: number) => scale >= max - epsilon,

  /** Largest scale that shows the whole image in the pane. */
  fit(viewportW: number, viewportH: number, imageW: number, imageH: number): number {
    if (viewportW <= 0 || viewportH <= 0 || imageW <= 0 || imageH <= 0) return 1;
    return Math.min(viewportW / imageW, viewportH / imageH);
  },

  /** Positive wheel deltas pinch in, negative deltas spread out. */
  pinch(scale: number, deltaY: number): number {
    return Math.min(max, Math.max(min, scale * Math.exp(-deltaY / 100)));
  },

  /** Next larger or smaller step, clamped to the range. */
  next(scale: number, direction: 1 | -1): number {
    return direction > 0
      ? steps.find((step) => step > scale + epsilon) ?? max
      : steps.findLast((step) => step < scale - epsilon) ?? min;
  },
};
