import type {ReadSnapshot} from './readSnapshot';

type JsonMap = Record<string, unknown>;
interface Image {id: string; name: string; path: string; url: string; extern: JsonMap}
interface Chapter {id: string; name: string; order: number; requestId: string | null; storageId: string | null; images: Image[]}
function map(value: unknown): JsonMap { return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonMap : {}; }
function text(value: unknown): string { return value == null ? '' : String(value); }
function trimmed(value: unknown): string { return text(value).trim(); }
function integer(value: unknown, fallback: number): number {
  const raw = text(value).trim();
  if (!/^[+-]?\d+$/.test(raw)) return fallback;
  const number = Number(raw);
  return Number.isSafeInteger(number) ? number : fallback;
}
function maps(value: unknown): JsonMap[] {
  return Array.isArray(value) ? value.filter(v => v && typeof v === 'object' && !Array.isArray(v)).map(map) : [];
}
function parse(raw: string): unknown { try { return JSON.parse(raw); } catch { return null; } }

/** 对应源 DownloadChapterAdapter.fromStoredMap，保留新旧目录字段的差异。 */
function fromStored(item: JsonMap): Chapter {
  const logical = trimmed(item.logicalKey), id = trimmed(item.id), task = trimmed(item.taskChapterId), request = trimmed(item.requestId), storage = trimmed(item.storageChapterId);
  const legacy = !logical && !task && !request && !storage;
  const order = integer(item.order, 1);
  if (item.images != null && !Array.isArray(item.images)) throw new TypeError('章节 images 必须是数组');
  const images = maps(item.images).map(image => {
    if (image.extern != null && (typeof image.extern !== 'object' || Array.isArray(image.extern))) throw new TypeError('图片 extern 必须是对象');
    return {id: text(image.id), name: text(image.name), path: text(image.path), url: text(image.url), extern: {...map(image.extern)}};
  });
  return {
    id: logical || id || task || request || String(order), name: trimmed(item.name), order,
    requestId: request || task || (legacy ? id : '') || null,
    storageId: storage || (!Object.prototype.hasOwnProperty.call(item, 'storageChapterId') ? id : '') || (legacy ? id : '') || null,
    images,
  };
}

/**
 * 解析下载章节并选择本地阅读内容。需要调用者提供当前下载记录与源一致的 MD5 计算。
 * 来源数据未迁移到目标存储时不得伪造记录；异常和空列表与源端一致。
 */
export function offlineReadSnapshot(options: {
  pluginId: string; comicId: string; order: number; chaptersJson: string; detailJson: string;
  hashChapterId: (id: string) => string;
}): ReadSnapshot {
  const plugin = options.pluginId.trim();
  if (!plugin) throw new Error('pluginId 不能为空');
  const main = maps(parse(options.chaptersJson)).map(fromStored);
  let chapters = main;
  if (!main.some(chapter => chapter.images.length > 0)) {
    try {
      const detail = map(parse(options.detailJson));
      const extension = map(detail.extern);
      // 源 fallback 先经 StoredChapter.fromMap/toMap，补齐 storageChapterId，丢弃 requestId。
      const fallback = maps(extension.downloadChapters).map(item => fromStored({
        id: text(item.id), name: text(item.name), order: integer(item.order, 1),
        logicalKey: text(item.logicalKey), taskChapterId: text(item.taskChapterId),
        storageChapterId: text(item.storageChapterId), groupTitle: text(item.groupTitle), images: item.images ?? [],
      }));
      if (fallback.length) chapters = fallback;
    } catch { chapters = main; }
  }
  if (!chapters.length) throw new Error(`本地下载没有章节数据: ${plugin}:${options.comicId}`);
  const target = String(options.order);
  const chapter = chapters.find(c => c.order === options.order) ?? chapters.find(c => c.id === target || (c.requestId || c.id) === target || String(c.order) === target) ?? chapters[0];
  const storageChapterId = chapter.storageId || options.hashChapterId(chapter.id.trim());
  const docs = chapter.images.map(image => ({id: image.id || chapter.id, originalName: image.name, path: image.path, fileServer: image.url, storageChapterId, extern: image.extern}));
  return {epId: chapter.id, epName: chapter.name, length: docs.length, epPages: String(docs.length), docs};
}
