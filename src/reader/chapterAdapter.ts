import type {ChapterRef} from './readSnapshot';

/** 详情页展示和阅读导航共同使用的规范化章节。 */
export interface OnlineChapter extends ChapterRef {
  name: string;
  groupTitle: string;
}

function map(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function optionalString(value: unknown, name: string): string {
  if (value == null) return '';
  if (typeof value !== 'string') throw new TypeError(`${name} 必须是字符串`);
  return value;
}

/**
 * 从 getComicDetail 响应的 normal.eps 生成阅读章节。
 * 与源解析一致，字段类型错误会抛出；所有 order 大于零时按 order 升序，否则保留原顺序。
 */
export function onlineChaptersFromDetail(response: unknown): OnlineChapter[] {
  const root = map(response);
  const data = map(root.data);
  const normal = map(Object.keys(data).length ? data.normal : root.normal);
  if (!Array.isArray(normal.eps)) throw new TypeError('normal.eps 必须是数组');
  const chapters = normal.eps.map((raw: unknown): OnlineChapter => {
    const item = map(raw);
    if (typeof item.name !== 'string' || typeof item.order !== 'number' || !Number.isFinite(item.order)) throw new TypeError('章节 name/order 无效');
    if (item.extern != null && (typeof item.extern !== 'object' || Array.isArray(item.extern))) throw new TypeError('章节 extern 无效');
    const rawId = optionalString(item.id, 'id').trim();
    const requestId = optionalString(item.requestId, 'requestId').trim();
    const logicalKey = optionalString(item.logicalKey, 'logicalKey').trim();
    const storageId = optionalString(item.storageChapterId, 'storageChapterId').trim();
    const order = Math.trunc(item.order);
    return {
      id: logicalKey || rawId || requestId || String(order),
      requestId: requestId || null,
      storageId: storageId || null,
      name: item.name.trim(),
      order,
      groupTitle: optionalString(item.groupTitle, 'groupTitle').trim(),
      extern: {...map(item.extern)},
    };
  });
  return chapters.every(chapter => chapter.order > 0)
    ? chapters.map((chapter, index) => ({chapter, index})).sort((a, b) => a.chapter.order - b.chapter.order || a.index - b.index).map(x => x.chapter)
    : chapters;
}
