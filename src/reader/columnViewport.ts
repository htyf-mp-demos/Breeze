import {
  chapterStreamSlotKey,
  middleVisibleChapterSlot,
  type StreamSlot,
} from './chapterStream';

export type ColumnCell = { index: number; item: StreamSlot };
export const columnAnchorConfig = { minIndexForVisible: 0 } as const;

// Native maintainVisibleContentPosition keeps the pixel anchor. Keep the logical
// anchor in the same commit, before publishing any visible page or history.
export class ColumnViewport {
  private slots: readonly StreamSlot[];
  private pendingIndex: number | null = null;
  private buffered: ColumnCell[] = [];
  private visible: ColumnCell[] = [];
  private published: string | null = null;
  constructor(slots: readonly StreamSlot[]) {
    this.slots = slots;
  }
  get settling() {
    return this.pendingIndex !== null;
  }
  get cells() {
    return this.visible;
  }

  get prependCommitted() {
    return (
      this.pendingIndex !== null &&
      this.slots[0]?.chapter.index === this.pendingIndex
    );
  }
  beginPrepend(index: number) {
    this.pendingIndex = index;
    this.buffered = [];
  }

  commit(slots: readonly StreamSlot[]) {
    if (this.slots === slots) return;
    const positions = new Map(
      slots.map((item, index) => [chapterStreamSlotKey(item), { index, item }]),
    );
    const rebase = (cells: ColumnCell[]) =>
      cells.flatMap(({ item }) => {
        const current = positions.get(chapterStreamSlotKey(item));
        return current ? [current] : [];
      });
    this.visible = rebase(this.visible);
    this.buffered = rebase(this.buffered);
    this.slots = slots;
  }

  observe(cells: ColumnCell[]) {
    // FlatList can deliver a queued event after its data has changed. Numeric
    // indices from that event now point into a different chapter.
    if (
      !cells.length ||
      cells.some(({ item, index }) => this.slots[index] !== item)
    )
      return false;
    if (this.settling) {
      // A transient frame showing only the newly inserted head is not a turn.
      const keys = new Set(
        this.visible.map(({ item }) => chapterStreamSlotKey(item)),
      );
      if (
        !keys.size ||
        cells.some(({ item }) => keys.has(chapterStreamSlotKey(item)))
      )
        this.buffered = cells;
      return false;
    }
    this.visible = cells;
    return true;
  }

  finishPrepend() {
    if (!this.prependCommitted) return false;
    this.pendingIndex = null;
    const buffered = this.buffered;
    this.buffered = [];
    return this.observe(buffered);
  }

  // A change in the edges of a multi-image viewport need not change its middle.
  // Boundary detection still runs when history does not need another write.
  takePage() {
    if (this.settling) return null;
    const item = middleVisibleChapterSlot(this.visible);
    if (!item) return null;
    const key = chapterStreamSlotKey(item);
    if (key === this.published) return null;
    this.published = key;
    return { key, item };
  }
}
