import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
import {onlineChaptersFromDetail} from './chapterAdapter';

function map(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function integer(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())) { const parsed = Number(value); if (Number.isSafeInteger(parsed)) return parsed; }
  return fallback;
}

/** 搜索页单次请求；响应 extern 由调用方用于下一页。 */
export async function searchOnlineComics(plugin: ComicPluginRuntime, options: {keyword: string; page: number; isSearchAggregate: boolean; extern: Record<string, unknown>}) {
  const response = await plugin.call('searchComic', [{keyword: options.keyword, page: options.page, isSearchAggregate: options.isSearchAggregate, extern: options.extern}]);
  const root = map(response), data = map(root.data);
  const body = Object.keys(data).length ? data : root;
  const paging = map(body.paging);
  const items = (Array.isArray(body.items) ? body.items : []).map((value: unknown, pageIndex: number) => {
    const item = map(value);
    return {page: options.page, pageIndex, id: item.id == null ? '' : String(item.id), title: item.title == null ? '' : String(item.title), data: item, raw: map(item.raw)};
  });
  return {source: root.source == null ? '' : String(root.source), extern: map(root.extern), paging: {page: integer(paging.page, 1), pages: integer(paging.pages, 1), total: integer(paging.total, 0), hasReachedMax: paging.hasReachedMax === true}, items};
}

/** 详情和阅读器使用同一章节适配，保留原始详情供后续展示。 */
export async function getOnlineComicDetail(plugin: ComicPluginRuntime, comicId: string, extern: Record<string, unknown> = {}) {
  const response = await plugin.call('getComicDetail', [{comicId, extern}]);
  const root = map(response), data = map(root.data);
  const body = Object.keys(data).length ? data : root;
  return {source: root.source == null ? '' : String(root.source), normal: map(body.normal), raw: map(body.raw), chapters: onlineChaptersFromDetail(response), requestExtern:{...extern}};
}
