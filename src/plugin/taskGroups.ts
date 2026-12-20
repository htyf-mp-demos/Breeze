/** 与源端一致，取消标记按运行时隔离并在 120 秒后过期。 */
export class TaskGroups {
  private readonly cancelled = new Map<string, number>();
  constructor(private readonly now: () => number = Date.now) {}

  begin(key: string): void { if (key.trim()) this.cancelled.delete(key); }
  cancel(key: string): void {
    if (!key.trim()) return;
    const now = this.now();
    for (const [item, expiry] of this.cancelled) if (expiry <= now) this.cancelled.delete(item);
    this.cancelled.set(key, now + 120_000);
  }
  isCancelled(value: unknown): boolean {
    if (typeof value !== 'string' || !value.trim()) return false;
    const expiry = this.cancelled.get(value);
    if (expiry === undefined) return false;
    if (expiry > this.now()) return true;
    this.cancelled.delete(value);
    return false;
  }
}
