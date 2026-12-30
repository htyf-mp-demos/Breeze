import type { HistoryStorage, ReadHistory } from './readHistory';
export const chapterPrefix = 'reader:readChapter:v1:';
export const chapterStorageKey = (uniqueKey: string) =>
  chapterPrefix + uniqueKey;
export type ReadChapter = {
  uniqueKey: string;
  source: string;
  comicId: string;
  chapterId: string;
  chapterTitle: string;
  chapterOrder: number;
  readAt: string;
  updatedAt: string;
};
type Page = Pick<
  ReadHistory,
  'source' | 'comicId' | 'chapterId' | 'chapterTitle' | 'chapterOrder'
>;
export function chapterIdentity(page: Page) {
  return [page.source.trim(), page.comicId.trim(), page.chapterId.trim()].join(
    ':',
  );
}
export function hasReadChapter(
  storage: HistoryStorage,
  source: string,
  comicId: string,
  chapterId: string,
) {
  const key = [source.trim(), comicId.trim(), chapterId.trim()].join(':');
  return !!storage.getString(chapterStorageKey(key));
}
export function markChapterRead(
  storage: HistoryStorage,
  page: Page,
  now = new Date().toISOString(),
) {
  const source = page.source.trim(),
    comicId = page.comicId.trim(),
    chapterId = page.chapterId.trim();
  if (!source || !comicId || !chapterId) return;
  const uniqueKey = chapterIdentity(page);
  const chapter: ReadChapter = {
    uniqueKey,
    source,
    comicId,
    chapterId,
    chapterTitle: page.chapterTitle.trim(),
    chapterOrder: page.chapterOrder,
    readAt: now,
    updatedAt: now,
  };
  storage.set(chapterStorageKey(uniqueKey), JSON.stringify(chapter));
}
