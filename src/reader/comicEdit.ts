import type { OfflineComic } from './offlineLibrary';
export type ComicEdit =
  | { kind: 'content'; chapters: OfflineComic['chapters'] }
  | { kind: 'cover'; cover: Record<string, unknown> }
  | { kind: 'title'; value: string }
  | { kind: 'chapter' | 'volume'; chapter: number; value: string }
  | { kind: 'chapters'; from: number; to: number }
  | { kind: 'images'; chapter: number; from: number; to: number };

export function editLocked(
  comic: Pick<OfflineComic, 'source' | 'comicId'>,
  tasks: readonly { source: string; comicId: string }[],
) {
  return tasks.some(
    t => t.source === comic.source && t.comicId === comic.comicId,
  );
}
function index<T>(items: readonly T[], i: number): T {
  if (!Number.isInteger(i) || i < 0 || i >= items.length)
    throw Error('Invalid selection');
  return items[i];
}
function reorder<T>(items: T[], from: number, to: number) {
  const item = index(items, from);
  index(items, to);
  const copy = items.slice();
  copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}
// Work on a copy. Physical image identities are independent of their displayed order.
export function applyComicEdit(record: OfflineComic, edit: ComicEdit) {
  if ('value' in edit && edit.kind !== 'volume' && !edit.value.trim())
    throw Error('Empty name');
  if (edit.kind === 'content') return { ...record, chapters: edit.chapters };
  if (edit.kind === 'cover')
    return {
      ...record,
      comicMetadata: {
        description: '',
        creator: {},
        titleMeta: [],
        metadata: [],
        ...record.comicMetadata,
        cover: edit.cover,
      },
    };
  if (edit.kind === 'title') return { ...record, title: edit.value.trim() };
  if (edit.kind === 'chapters')
    return {
      ...record,
      chapters: reorder(record.chapters, edit.from, edit.to).map((item, i) => ({
        ...item,
        chapter: { ...item.chapter, order: i + 1 },
      })),
    };
  const chapters = record.chapters.slice();
  const item = index(chapters, edit.chapter);
  const { chapter, snapshot } = item;
  if (edit.kind === 'images')
    chapters[edit.chapter] = {
      ...item,
      snapshot: {
        ...snapshot,
        docs: reorder(snapshot.docs, edit.from, edit.to),
      },
    };
  else if (edit.kind === 'volume')
    chapters[edit.chapter] = {
      ...item,
      chapter: { ...chapter, groupTitle: edit.value.trim() },
    };
  else
    chapters[edit.chapter] = {
      ...item,
      chapter: { ...chapter, name: edit.value.trim() },
      snapshot: { ...snapshot, epName: edit.value.trim() },
    };
  return { ...record, chapters };
}
