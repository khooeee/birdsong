/** Only one of this computer's windows talks at a time: starting voice in one stops it in the others. */
export class MicHolder {
  private stop: (() => void) | null = null;

  /** `stop` ends the caller's own voice. Pass the same function every time. */
  take(stop: () => void): void {
    const previous = this.stop;
    this.stop = stop;
    if (previous !== stop) previous?.();
  }
}
