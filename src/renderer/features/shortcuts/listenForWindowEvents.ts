import type { WindowEventName, WindowEvents } from "../../../shared/windowEvents";

type Handlers = { [Name in WindowEventName]?: (detail: WindowEvents[Name]) => void };

/** Run a handler for each named window event. Returns a function that stops listening, to return from an effect. */
export function listenForWindowEvents(handlers: Handlers): () => void {
  const stops = Object.entries(handlers).map(([name, handler]) => {
    // An event sent without a payload has a null detail.
    const listener = (event: Event) => (handler as (detail: unknown) => void)((event as CustomEvent).detail ?? undefined);
    window.addEventListener(name, listener);
    return () => window.removeEventListener(name, listener);
  });
  return () => stops.forEach((stop) => stop());
}
