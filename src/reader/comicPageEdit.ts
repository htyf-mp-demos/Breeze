import type { OfflineComic, OfflineChapter } from './offlineLibrary';
import { offlineChapterIsJm } from './offlineLibrary';
import { CURRENT_IMAGE_REVISION } from './imageRevision';
import type { ReadPage } from './readSnapshot';
import type { ComicEdit } from './comicEdit';
import { backupAssetPaths } from '../storage/backupAssetPaths';
import { normalizeStoredAssetPath } from './assetPaths';

export type LocalPhoto = { name: string; path: string };
export type LocalChapter = {
  name: string;
  volume: string;
  photos: LocalPhoto[];
};
export type EditorAction =
  | { kind: 'add'; value: string }
  | { kind: 'remove'; chapter: number }
  | { kind: 'delete'; chapter: number; pages: number[] }
  | { kind: 'move'; chapter: number; pages: number[]; target: number }
  | { kind: 'photos'; chapter: number }
  | { kind: 'archive' };
export type PreparedAction =
  | Exclude<EditorAction, { kind: 'photos' | 'archive' }>
  | { kind: 'photos'; chapter: number; photos: LocalPhoto[] }
  | { kind: 'archive'; chapters: LocalChapter[] };
type Paths = ReturnType<typeof backupAssetPaths>;
export type EditFiles = {
  id: () => string;
  exists: (name: string) => Promise<boolean>;
  locate: (paths: Paths) => Promise<string>;
  copy: (input: string, name: string) => Promise<void>;
  remove: (name: string) => Promise<void>;
};
function withPages(item: OfflineChapter, docs: ReadPage[]): OfflineChapter {
  const extern = { ...item.chapter.extern };
  if (docs.length) delete extern.breezeEmpty;
  else extern.breezeEmpty = true;
  return {
    ...item,
    chapter: { ...item.chapter, extern },
    snapshot: {
      ...item.snapshot,
      docs,
      length: docs.length,
      epPages: String(docs.length),
    },
  };
}
function storage(item: OfflineChapter) {
  return (
    item.chapter.storageId?.trim() ||
    item.snapshot.docs.find(x => x.storageChapterId)?.storageChapterId ||
    item.snapshot.epId
  );
}
function chapterAt(all: OfflineChapter[], index: number) {
  if (!Number.isInteger(index) || !all[index]) throw Error('Missing chapter');
  return all[index];
}
// Copy into unused destinations, commit the index once, then retire only unreferenced files.
export async function editDownloadedPages(
  record: OfflineComic,
  edit: PreparedAction,
  files: EditFiles,
  commit: (change: ComicEdit) => OfflineComic,
) {
  const chapters = record.chapters.slice(),
    created: string[] = [],
    retired: Paths[] = [];
  const paths = (item: OfflineChapter, page: ReadPage) =>
    backupAssetPaths({
      from: record.source,
      comicId: record.comicId,
      chapterId: item.snapshot.epId,
      storageChapterId: page.storageChapterId || item.snapshot.epId,
      path: page.path,
      isCover: false,
      jmDecoded: offlineChapterIsJm(item, record.source),
    });
  const reserved = new Set<string>();
  const references = () => {
    const result = new Set<string>();
    for (const item of chapters)
      for (const page of item.snapshot.docs) {
        if (!page.path) continue;
        const asset = paths(item, page);
        result.add(asset.name);
        for (const alias of asset.legacy) result.add(alias);
      }
    return result;
  };
  const original = references();
  function add(name: string, groupTitle = '') {
    if (!name.trim()) throw Error('Empty name');
    const id = 'local:' + files.id();
    if (chapters.some(c => c.chapter.id === id))
      throw Error('Duplicate chapter');
    const order =
      chapters.reduce((n, c) => Math.max(n, c.chapter.order), 0) + 1;
    const item = withPages(
      {
        chapter: {
          name: name.trim(),
          id,
          storageId: id,
          requestId: '',
          order,
          groupTitle,
          extern: {},
        },
        snapshot: {
          epId: id,
          epName: name.trim(),
          docs: [],
          length: 0,
          epPages: '0',
        },
        imageRevision: CURRENT_IMAGE_REVISION,
        imageKind: 'plain',
      },
      [],
    );
    chapters.push(item);
    return chapters.length - 1;
  }
  async function install(
    target: OfflineChapter,
    page: ReadPage,
    input: string,
  ) {
    const base = normalizeStoredAssetPath(page.path),
      dot = base.lastIndexOf('.');
    const stem = dot > 0 ? base.slice(0, dot) : base,
      ext = dot > 0 ? base.slice(dot) : '';
    for (let i = 0; i < 10000; i++) {
      const next = {
        ...page,
        path: i ? stem + '_' + i + ext : base,
        storageChapterId: storage(target),
      };
      const { name } = paths(target, next);
      if (
        reserved.has(name) ||
        original.has(name) ||
        (await files.exists(name))
      )
        continue;
      reserved.add(name);
      await files.copy(input, name);
      created.push(name);
      return next;
    }
    throw Error('Name collision');
  }
  async function append(index: number, photos: LocalPhoto[]) {
    if (!photos.length) throw Error('No photos');
    const item = chapterAt(chapters, index),
      docs = item.snapshot.docs.slice();
    for (const photo of photos) {
      const page = {
        id: 'local:' + files.id(),
        originalName: photo.name,
        path: photo.name,
        fileServer: '',
        extern: { local: true },
        storageChapterId: storage(item),
      };
      docs.push(await install(item, page, photo.path));
    }
    chapters[index] = withPages(item, docs);
  }
  let saved: OfflineComic, retained: Set<string>;
  try {
    if (edit.kind === 'add') add(edit.value);
    else if (edit.kind === 'photos') await append(edit.chapter, edit.photos);
    else if (edit.kind === 'archive') {
      if (!edit.chapters.length) throw Error('No chapters');
      for (const next of edit.chapters)
        await append(add(next.name, next.volume), next.photos);
    } else {
      const item = chapterAt(chapters, edit.chapter),
        docs = item.snapshot.docs;
      const selected = new Set(
        edit.kind === 'remove' ? docs.map((_, i) => i) : edit.pages,
      );
      if (edit.kind !== 'remove' && !selected.size) throw Error('Select pages');
      for (const i of selected)
        if (!Number.isInteger(i) || !docs[i]) throw Error('Invalid selection');
      const target =
        edit.kind === 'move' ? chapterAt(chapters, edit.target) : null;
      if (target === item) throw Error('Select another chapter');
      const moved: ReadPage[] = [];
      for (const [index, page] of docs.entries()) {
        if (!selected.has(index)) continue;
        if (page.extern.downloadSkipped === true) {
          if (target)
            moved.push({ ...page, storageChapterId: storage(target) });
          continue;
        }
        const source = paths(item, page);
        if (target) {
          const next = { ...page, storageChapterId: storage(target) };
          const dest = paths(target, next);
          if (
            source.name === dest.name &&
            !target.snapshot.docs.some(
              p => p.path && paths(target, p).name === dest.name,
            ) &&
            !reserved.has(dest.name)
          ) {
            reserved.add(dest.name);
            moved.push(next);
            continue;
          }
          moved.push(await install(target, page, await files.locate(source)));
        }
        retired.push(source);
      }
      if (edit.kind === 'remove') chapters.splice(edit.chapter, 1);
      else
        chapters[edit.chapter] = withPages(
          item,
          docs.filter((_, i) => !selected.has(i)),
        );
      if (target && edit.kind === 'move')
        chapters[edit.target] = withPages(target, [
          ...target.snapshot.docs,
          ...moved,
        ]);
    }
    retained = references();
    saved = commit({ kind: 'content', chapters });
  } catch (error) {
    for (const path of created) await files.remove(path).catch(() => {});
    throw error;
  }
  for (const ref of retired) {
    if (retained.has(ref.name)) continue;
    for (const path of [ref.name, ...ref.legacy])
      if (!retained.has(path)) await files.remove(path).catch(() => {});
  }
  return saved;
}
