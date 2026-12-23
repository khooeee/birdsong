import { scrollPlaceSavers } from "./scrollPlaceSavers";

/**
 * Scroll `scroller` straight to `message` and keep it in view while images and replies around it load.
 * Not animated: any change to the transcript puts the scroller back at its saved place, which would
 * stop a smooth scroll partway.
 */
export function jumpToMessage(scroller: HTMLElement, message: HTMLElement, block: ScrollLogicalPosition): void {
  message.scrollIntoView({ behavior: "instant", block });
  scrollPlaceSavers.get(scroller)?.(message);
}
