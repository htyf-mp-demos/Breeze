import type { HistoryStorage } from '../reader/readHistory';

/** 与 ComicDetailSettingState 同序，四项均默认显示。 */
export const detailActions = [
  'Like',
  'Comment',
  'LocalCollect',
  'CloudCollect',
] as const;
export type DetailAction = (typeof detailActions)[number];
const key = (name: DetailAction) =>
  'appearance:comicDetail:show' + name + 'Action';

/** 只持久化可见性，不修改点赞、收藏或图源能力。 */
export function saveDetailAction(
  storage: HistoryStorage,
  name: DetailAction,
  value: boolean,
) {
  storage.set(key(name), String(value));
}
export function readDetailActions(storage: HistoryStorage) {
  return detailActions.filter(name => storage.getString(key(name)) !== 'false');
}

/** 源页按实际内容宽度排布，最后一排居中。 */
export function detailActionWidth(width: number, count: number) {
  if (count <= 0 || width <= 0) return 0;
  if (width >= 900) return 136;
  const columns = Math.min(count, width < 420 ? 2 : 4);
  return Math.max(0, Math.min(220, (width - 10 * (columns - 1)) / columns));
}
