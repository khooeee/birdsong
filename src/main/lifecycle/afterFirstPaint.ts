const FALLBACK_MS = 2000;

let start: (() => void) | null = null;
let painted = false;
let ran = false;
let fallback: ReturnType<typeof setTimeout> | null = null;

function run(): void {
  if (ran || !start) return;
  ran = true;
  if (fallback) clearTimeout(fallback);
  fallback = null;
  start();
}

/** Start background launch work after first paint, with a short fallback if that mark never arrives. */
export const afterFirstPaint = {
  start(next: () => void): void {
    start = next;
    fallback = setTimeout(() => {
      painted = true;
      run();
    }, FALLBACK_MS);
    if (painted) run();
  },

  note(): void {
    painted = true;
    run();
  },
};
