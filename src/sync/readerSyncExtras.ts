import type { BatchStorage, BatchChange } from './recoverableBatch';
import { mergeByUniqueKey, timestampMicros } from './mergeByUniqueKey';
import type { SearchSubscription } from '../plugin/searchSubscription';
import { subscriptionStorageKey } from '../plugin/searchSubscriptionStore';
import {
  chapterPrefix,
  chapterStorageKey,
  type ReadChapter,
} from '../reader/readChapter';

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('同步记录格式无效');
  return value as Record<string, unknown>;
}
function field(value: unknown) {
  return value == null || value === ''
    ? {}
    : record(typeof value === 'string' ? JSON.parse(value) : value);
}
function text(value: unknown) {
  if (typeof value !== 'string') throw new Error('同步记录字段类型无效');
  return value;
}
function date(value: unknown) {
  const result = text(value);
  timestampMicros(result);
  return result;
}
function number(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value))
    throw new Error('同步记录数值无效');
  return value;
}
function flag(value: unknown) {
  if (value == null) return false;
  if (typeof value !== 'boolean') throw new Error('同步记录状态无效');
  return value;
}
type Entry = Omit<SearchSubscription, 'lastCheckFailed'>;
export function parseSubscription(value: unknown, cloud: boolean): Entry {
  const v = record(value);
  const source = text(v.source),
    uniqueKey = text(v.uniqueKey);
  if (
    !source.trim() ||
    !uniqueKey.startsWith('sub:' + source.trim() + ':') ||
    (v.schemaVersion ?? 1) !== 1
  )
    throw new Error('搜索订阅身份或版本无效');
  return {
    source,
    uniqueKey,
    keyword: text(v.keyword),
    extern: field(cloud ? v.externJson : v.extern),
    cover: field(v.cover),
    lastFirstComicId: text(v.lastFirstComicId ?? ''),
    lastFirstComicTitle: text(v.lastFirstComicTitle ?? ''),
    lastFirstChapterCount: number(v.lastFirstChapterCount ?? 0),
    detectedFirstComicId: text(v.detectedFirstComicId ?? ''),
    detectedFirstComicTitle: text(v.detectedFirstComicTitle ?? ''),
    detectedFirstChapterCount: number(v.detectedFirstChapterCount ?? 0),
    hasUpdate: flag(v.hasUpdate),
    deleted: flag(v.deleted),
    updateTime: date(v.updateTime),
    createdAt: date(v.createdAt),
    updatedAt: date(v.updatedAt),
    schemaVersion: 1,
  };
}
export function subscriptionToCloud(entry: Entry) {
  const { extern, cover, ...fields } = entry;
  return {
    ...fields,
    externJson: JSON.stringify(extern),
    cover: Object.keys(cover).length ? JSON.stringify(cover) : '',
  };
}
function parseChapter(value: unknown): ReadChapter {
  const v = record(value);
  const source = text(v.source),
    comicId = text(v.comicId),
    chapterId = text(v.chapterId),
    uniqueKey = text(v.uniqueKey);
  if (
    !source.trim() ||
    !comicId.trim() ||
    !chapterId.trim() ||
    uniqueKey !== [source.trim(), comicId.trim(), chapterId.trim()].join(':')
  )
    throw new Error('已读章节身份无效');
  return {
    source,
    comicId,
    chapterId,
    uniqueKey,
    chapterOrder: number(v.chapterOrder),
    chapterTitle: text(v.chapterTitle),
    readAt: date(v.readAt),
    updatedAt: date(v.updatedAt),
  };
}
export function snapshotExtras(storage: BatchStorage) {
  const raw = new Map<string, string>();
  const chapters: ReadChapter[] = [];
  for (const key of storage.getAllKeys()) {
    if (!key.startsWith(chapterPrefix)) continue;
    const encoded = storage.getString(key);
    if (!encoded) throw new Error('已读章节数据缺失');
    const chapter = parseChapter(JSON.parse(encoded));
    if (chapterStorageKey(chapter.uniqueKey) !== key)
      throw new Error('已读章节键不匹配');
    raw.set(key, encoded);
    chapters.push(chapter);
  }
  const stored = storage.getString(subscriptionStorageKey);
  if (stored !== undefined) raw.set(subscriptionStorageKey, stored);
  const list: unknown = stored === undefined ? [] : JSON.parse(stored);
  if (!Array.isArray(list)) throw new Error('搜索订阅列表无效');
  const subscriptions = list.map(v => parseSubscription(v, false));
  if (
    new Set(subscriptions.map(v => v.uniqueKey)).size !== subscriptions.length
  )
    throw new Error('搜索订阅记录重复');
  return { raw, chapters, subscriptions };
}
export function planExtras(
  snapshot: ReturnType<typeof snapshotExtras>,
  subscriptions: unknown[],
  chapters: unknown[],
): BatchChange[] {
  const changes: BatchChange[] = [];
  const merged = mergeByUniqueKey(
    snapshot.subscriptions,
    subscriptions.map(v => parseSubscription(v, true)),
  );
  if (merged.some((item, i) => item !== snapshot.subscriptions[i])) {
    changes.push({
      key: subscriptionStorageKey,
      expected: snapshot.raw.get(subscriptionStorageKey) ?? null,
      value: JSON.stringify(merged),
    });
  }
  const seen = new Set(snapshot.chapters);
  for (const chapter of mergeByUniqueKey(
    snapshot.chapters,
    chapters.map(parseChapter),
  )) {
    if (seen.has(chapter)) continue;
    const key = chapterStorageKey(chapter.uniqueKey);
    changes.push({
      key,
      expected: snapshot.raw.get(key) ?? null,
      value: JSON.stringify(chapter),
    });
  }
  return changes;
}
