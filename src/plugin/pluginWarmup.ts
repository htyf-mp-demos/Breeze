interface Source {
  id: string;
  enabled: boolean;
  bundle: string;
}
interface Runtime {
  dispose(): void;
}
type Pending<T> = {
  bundle: string;
  controller: AbortController;
  ready: Promise<T>;
};

/** Only unclaimed startup runtimes are owned here. A foreground switch takes ownership. */
export class PluginWarmup<T extends Runtime> {
  private pending = new Map<string, Pending<T>>();
  private seen = new Map<string, string>();
  private open: (id: string, bundle: string, signal: AbortSignal) => Promise<T>;
  private report: (id: string, error: unknown) => void;
  constructor(
    open: PluginWarmup<T>['open'],
    report: PluginWarmup<T>['report'],
  ) {
    this.open = open;
    this.report = report;
  }

  sync(items: readonly Source[], current: string) {
    const enabled = new Map(
      items.filter(p => p.enabled).map(p => [p.id, p.bundle]),
    );
    for (const [id, bundle] of this.seen) {
      if (enabled.get(id) !== bundle) {
        this.drop(id);
        this.seen.delete(id);
      }
    }
    for (const [id, bundle] of enabled) {
      if (this.seen.has(id)) continue;
      this.seen.set(id, bundle);
      if (id === current) continue;
      const controller = new AbortController();
      const ready = Promise.resolve().then(() => {
        if (controller.signal.aborted) throw new Error('图源初始化已取消');
        return this.open(id, bundle, controller.signal);
      });
      const entry = { bundle, controller, ready };
      this.pending.set(id, entry);
      void ready.catch(error => {
        if (this.pending.get(id) !== entry) return;
        this.pending.delete(id);
        this.report(id, error);
      });
    }
  }

  take(id: string, bundle: string, signal: AbortSignal) {
    const entry = this.pending.get(id);
    if (!entry) return;
    if (entry.bundle !== bundle) {
      this.drop(id);
      return;
    }
    this.pending.delete(id);
    const cancel = () => entry.controller.abort();
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
    return entry.ready.finally(() =>
      signal.removeEventListener('abort', cancel),
    );
  }

  invalidate(id: string) {
    this.drop(id);
    this.seen.delete(id);
  }
  private drop(id: string) {
    const entry = this.pending.get(id);
    if (!entry) return;
    this.pending.delete(id);
    entry.controller.abort();
    void entry.ready.then(
      runtime => runtime.dispose(),
      () => {},
    );
  }
  dispose() {
    for (const id of this.pending.keys()) this.drop(id);
    this.seen.clear();
  }
}
