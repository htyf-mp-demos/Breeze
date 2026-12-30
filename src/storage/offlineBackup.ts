import type { BatchStorage } from '../sync/recoverableBatch';
import {
  OfflineLibrary,
  readOfflineChapter,
  offlineChapterIsJm,
  type OfflineComic,
  type OfflineChapter,
} from '../reader/offlineLibrary';
import { backupAssetPaths } from './backupAssetPaths';
import { JM_SOURCE_ID, CURRENT_IMAGE_REVISION } from '../reader/imageRevision';

type Row = Record<string, unknown>;
const prefix = 'reader-download:v1:';
function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid offline backup');
}
function object(v: unknown) {
  check(v && typeof v === 'object' && !Array.isArray(v));
  return v as Row;
}
function string(value: unknown) {
  check(typeof value === 'string');
  return value;
}
function field(value: unknown, empty: unknown) {
  return value == null || value === '' ? empty : JSON.parse(string(value));
}
function array(v: unknown): unknown[] {
  check(Array.isArray(v));
  return v;
}
function timestamp(v: unknown) {
  const text = string(v);
  check(Number.isFinite(Date.parse(text)));
  return text;
}
export function captureDownloads(storage: BatchStorage) {
  const result = new Map<string, string>();
  for (const key of storage.getAllKeys()) {
    if (
      !key.startsWith(prefix) &&
      !key.startsWith('reader:downloadJournal:v1:') &&
      !key.startsWith('bookshelf:cover:download:')
    )
      continue;
    const value = storage.getString(key);
    if (value !== undefined) result.set(key, value);
  }
  return result;
}
export function encodeChapter(item: OfflineChapter) {
  const { chapter, snapshot } = item;
  const storageChapterId =
    chapter.storageId?.trim() ||
    snapshot.docs.find(p => p.storageChapterId)?.storageChapterId ||
    snapshot.epId;
  return {
    id: storageChapterId,
    name: chapter.name,
    order: chapter.order,
    logicalKey: chapter.id,
    taskChapterId: chapter.requestId || chapter.id,
    storageChapterId,
    groupTitle: chapter.groupTitle,
    extern: chapter.extern,
    epId: snapshot.epId,
    epName: snapshot.epName,
    imageRevision: item.imageRevision,
    imageKind: item.imageKind,
    jmDecoded: item.jmDecoded,
    images: snapshot.docs.map(page => ({
      id: page.id,
      name: page.originalName,
      path: page.path,
      url: page.fileServer,
      extern: page.extern,
      storageChapterId: page.storageChapterId || snapshot.epId,
    })),
  };
}
export function exportDownloads(storage: BatchStorage) {
  const library = new OfflineLibrary(storage);
  const rows = [];
  for (const [key, value] of captureDownloads(storage)) {
    if (!key.startsWith(prefix) || !value) continue;
    const raw = object(JSON.parse(value)),
      source = string(raw.source),
      comicId = string(raw.comicId);
    const item = library.get(source, comicId);
    check(
      item &&
        key === prefix + JSON.stringify([source, comicId]) &&
        item.chapters.length === array(raw.chapters).length,
    );
    const m = item.comicMetadata;
    check(!raw.comicMetadata || m);
    rows.push({
      source,
      comicId,
      title: item.title,
      uniqueKey: source + ':' + comicId,
      description: m?.description ?? '',
      cover: JSON.stringify(m?.cover ?? {}),
      creator: JSON.stringify(m?.creator ?? {}),
      metadata: JSON.stringify(m?.metadata ?? []),
      titleMeta: JSON.stringify(m?.titleMeta ?? []),
      updatedAt: item.updatedAt,
      createdAt: item.downloadedAt,
      downloadedAt: item.downloadedAt,
      deleted: false,
      schemaVersion: 1,
      storageRoot: '',
      ...(item.chapters.length ? {} : { editedEmpty: true }),
      chapters: JSON.stringify(item.chapters.map(encodeChapter)),
    });
  }
  return rows;
}
function decodeChapter(value: unknown, source: string) {
  const row = object(value),
    storageId = string(row.storageChapterId || row.id),
    id = string(row.logicalKey || row.taskChapterId || row.id),
    name = string(row.name ?? '');
  const docs = array(row.images).map(v => {
    const image = object(v);
    return {
      id: string(image.id ?? ''),
      originalName: string(image.name ?? ''),
      path: string(image.path ?? ''),
      fileServer: string(image.url ?? ''),
      storageChapterId: string(image.storageChapterId || storageId),
      extern: object(image.extern ?? {}),
    };
  });
  const item = readOfflineChapter({
    chapter: {
      id,
      name,
      order: row.order,
      storageId,
      requestId: row.taskChapterId || row.requestId || id,
      groupTitle: row.groupTitle ?? '',
      extern: docs.length
        ? (row.extern ?? {})
        : { ...object(row.extern ?? {}), breezeEmpty: true },
    },
    snapshot: { epId: row.epId || id, epName: row.epName ?? name, docs },
    imageKind: row.imageKind,
    jmDecoded: row.jmDecoded,
    imageRevision:
      row.imageRevision ??
      (source === JM_SOURCE_ID ? CURRENT_IMAGE_REVISION : undefined),
  });
  check(item && storageId.trim() && item.snapshot.docs.length === docs.length);
  return item;
}
// Return canonical paths derived from record identities. Treat all archive filenames and storageRoot values as untrusted.
export function stageDownloads(value: unknown) {
  const records = new Map<string, string>(),
    assets = new Set<string>(),
    aliases = new Map<string, string[]>();
  for (const v of array(value)) {
    const row = object(v);
    if (row.deleted === true) continue;
    const source = string(row.source),
      comicId = string(row.comicId),
      key = prefix + JSON.stringify([source, comicId]);
    check(
      source &&
        source === source.trim() &&
        comicId &&
        comicId === comicId.trim() &&
        !records.has(key) &&
        row.uniqueKey === source + ':' + comicId,
    );
    const chapters = array(field(row.chapters, [])).map(v =>
      decodeChapter(v, source),
    );
    check(
      (chapters.length || row.editedEmpty === true || row.chapters === '[]') &&
        new Set(chapters.map(c => c.chapter.id)).size === chapters.length,
    );
    const cover = object(field(row.cover, {}));
    const record: OfflineComic = {
      source,
      comicId,
      title: string(row.titleOverride || row.title),
      chapters,
      updatedAt: timestamp(row.updatedAt),
      downloadedAt: timestamp(row.downloadedAt || row.updatedAt),
      comicMetadata: {
        description: string(row.description ?? ''),
        cover,
        creator: object(field(row.creator, {})),
        titleMeta: array(field(row.titleMeta, [])),
        metadata: array(field(row.metadata, [])),
      },
    };
    const add = (
      path: string,
      chapterId: string,
      storageChapterId: string,
      isCover: boolean,
      jmDecoded: boolean,
    ) => {
      const { name, legacy } = backupAssetPaths({
        from: source,
        comicId,
        chapterId,
        storageChapterId,
        path,
        isCover,
        jmDecoded,
      });
      assets.add(name);
      if (legacy.length)
        aliases.set(name, [
          ...new Set([...(aliases.get(name) ?? []), ...legacy]),
        ]);
    };
    const path = cover.path || object(cover.extern ?? {}).path;
    if (path) add(string(path), '', '', true, false);
    for (const item of chapters) {
      const jm = offlineChapterIsJm(item, source);
      for (const page of item.snapshot.docs) {
        if (page.extern.downloadSkipped === true) continue;
        add(page.path, item.snapshot.epId, page.storageChapterId, false, jm);
      }
    }
    records.set(
      key,
      JSON.stringify(
        chapters.length ? record : { ...record, editedEmpty: true },
      ),
    );
  }
  return { records, assets, aliases };
}
