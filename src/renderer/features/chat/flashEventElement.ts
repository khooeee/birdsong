import { jumpToMessage } from "../sessions/jumpToMessage";

/** Jump to the top of an event element in `scroller` and flash it (find / navigate-to-event). */
export function flashEventElement(scroller: HTMLElement, el: HTMLElement): () => void {
  let raf1 = 0;
  let raf2 = 0;
  let t = 0;
  raf1 = requestAnimationFrame(() => {
    raf2 = requestAnimationFrame(() => {
      jumpToMessage(scroller, el);
      el.classList.remove("highlight");
      void el.offsetWidth;
      el.classList.add("highlight");
      t = window.setTimeout(() => el.classList.remove("highlight"), 1200);
    });
  });
  return () => {
    cancelAnimationFrame(raf1);
    cancelAnimationFrame(raf2);
    clearTimeout(t);
    el.classList.remove("highlight");
  };
}
