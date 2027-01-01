/** Runs tasks one at a time, in the order they were added. A failed task does not stop the next one. */
export class SerialQueue {
  private tail: Promise<void> = Promise.resolve();

  run<T>(task: () => T | Promise<T>): Promise<T> {
    const result = this.tail.then(task);
    this.tail = result.then(() => {}, () => {});
    return result;
  }

  /** Resolves once every task added so far has finished. */
  idle(): Promise<void> {
    return this.tail;
  }
}
