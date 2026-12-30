import type { ReadHistory } from './readHistory';
type Snapshot = Omit<ReadHistory, 'createdAt' | 'lastReadAt'>;

// Keep the latest observed page, including its source, until the next sample.
// Never derive a queued write from whichever comic is open at flush time.
export class ReaderHistorySampler {
  private current?: Snapshot;
  private saved?: Snapshot;
  private savedAt = 0;
  constructor(
    private persist: (page: Snapshot, entered: boolean) => void,
    private stillCurrent: (page: Snapshot) => boolean,
  ) {}
  observe(page: Snapshot) {
    this.current = page;
  }
  sample(force = false, now = Date.now()) {
    const page = this.current,
      prev = this.saved;
    if (!page) return;
    if (
      prev &&
      prev.source === page.source &&
      prev.comicId === page.comicId &&
      prev.chapterId === page.chapterId &&
      prev.chapterOrder === page.chapterOrder &&
      prev.pageIndex === page.pageIndex
    ) {
      // Don't revive a deleted record or overwrite a position received via sync.
      if (force || now - this.savedAt < 30000 || !this.stillCurrent(page))
        return;
    }
    this.persist(
      page,
      !prev ||
        prev.source !== page.source ||
        prev.comicId !== page.comicId ||
        prev.chapterId !== page.chapterId,
    );
    this.saved = page;
    this.savedAt = now;
  }
  stop() {
    try {
      this.sample(true);
    } finally {
      this.current = this.saved = undefined;
    }
  }
}
