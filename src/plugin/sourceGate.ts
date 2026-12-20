/** 同步标记图源切换，避免 React 提交新状态之前仍能使用旧运行时。 */
export class SourceGate {
  private loading = true;
  constructor(private selected: string) {}
  select(id: string): boolean {
    if (this.loading || id === this.selected) return false;
    this.selected = id;
    this.loading = true;
    return true;
  }
  settle(id: string): void {
    if (id === this.selected) this.loading = false;
  }
  accepts(id: string): boolean {
    return !this.loading && id === this.selected;
  }
}
