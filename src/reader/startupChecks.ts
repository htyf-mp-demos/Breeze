export type StartupChecks = {
  follow: (signal: AbortSignal) => Promise<void>;
  enabled: () => boolean;
  subscriptions: (signal: AbortSignal) => Promise<void>;
  report: (error: unknown) => void;
};
// Startup checks never enter the foreground operation queue. A failed follow
// check must not suppress the subsequent subscription check.
export function scheduleStartupChecks(checks: StartupChecks) {
  const controller = new AbortController();
  const signal = controller.signal;
  const timer = setTimeout(async () => {
    try {
      await checks.follow(signal);
    } catch (e) {
      if (!signal.aborted) checks.report(e);
    }
    if (signal.aborted) return;
    try {
      if (checks.enabled()) await checks.subscriptions(signal);
    } catch (e) {
      if (!signal.aborted) checks.report(e);
    }
  }, 60000);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}
