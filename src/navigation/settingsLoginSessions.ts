import type { ComicPluginRuntime } from '../plugin/unifiedComicPlugin';

// Routes carry an opaque identifier. Only the settings page owns and disposes
// the runtime. Missing sessions must never fall back to another source.
export class SettingsLoginSessions {
  private next = 0;
  private sessions = new Map<
    number,
    { plugin: ComicPluginRuntime; complete: () => void }
  >();
  open(plugin: ComicPluginRuntime, complete: () => void) {
    const id = ++this.next;
    this.sessions.set(id, { plugin, complete });
    return id;
  }
  resolve(id: number | undefined, fallback: ComicPluginRuntime | null) {
    return id === undefined
      ? fallback
      : (this.sessions.get(id)?.plugin ?? null);
  }
  close(id: number) {
    this.sessions.delete(id);
  }
  finish(id: number) {
    const item = this.sessions.get(id);
    if (!item) return;
    this.close(id);
    item.complete();
  }
}
export const settingsLogins = new SettingsLoginSessions();
