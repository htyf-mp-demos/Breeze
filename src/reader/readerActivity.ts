// Each mounted reader owns its scroll state, including during route transitions.
export class ReaderActivityGate {
  private readers = new Set<object>();
  private scrolling = new Set<object>();
  private exits = new Set<() => void>();
  private idle = new Set<() => void>();

  enter() {
    const reader = {};
    this.readers.add(reader);
    const setScrolling = (active: boolean) => {
      if (!this.readers.has(reader)) return;
      if (active) this.scrolling.add(reader);
      else if (this.scrolling.delete(reader) && !this.scrolling.size) {
        this.idle.forEach(wake => wake());
      }
    };
    return {
      setScrolling,
      dispose: () => {
        setScrolling(false);
        if (this.readers.delete(reader) && !this.readers.size) {
          this.exits.forEach(wake => wake());
        }
      },
    };
  }

  limit(requested: number) {
    return this.readers.size ? 1 : Math.max(1, requested);
  }

  private wait(waiters: Set<() => void>, ms: number, signal?: AbortSignal) {
    return new Promise<void>(resolve => {
      const wake = () => {
        clearTimeout(timer);
        waiters.delete(wake);
        signal?.removeEventListener('abort', wake);
        resolve();
      };
      const timer = setTimeout(wake, ms);
      waiters.add(wake);
      if (signal?.aborted) wake();
      else signal?.addEventListener('abort', wake);
    });
  }

  waitForExit(signal?: AbortSignal) {
    return this.wait(this.exits, 250, signal);
  }

  yieldIfScrolling(signal?: AbortSignal) {
    if (this.scrolling.size) return this.wait(this.idle, 280, signal);
  }
}

export const readerActivity = new ReaderActivityGate();
