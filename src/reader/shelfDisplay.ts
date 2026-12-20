import type { SortStorage } from './shelfSortSettings';

/** tree 显示当前目录，flat 合并所有目录，root 只显示根目录链接。 */
export type FolderDisplay = 'tree' | 'flat' | 'root';
type Scope = 'favorite' | 'download';
/** 列数仅保存在本机，收藏与下载分别记忆目录显示方式。 */
export type ShelfDisplay = Record<Scope, FolderDisplay> & { columns: number };
export function readShelfDisplay(storage: SortStorage): ShelfDisplay {
  const read = (scope: Scope) => {
    const mode = storage.getString('bookshelf:' + scope + ':display');
    return mode === 'flat' || mode === 'root' ? mode : 'tree';
  };
  const columns = Number(storage.getString('bookshelf:columns'));
  return {
    favorite: read('favorite'),
    download: read('download'),
    columns: [2, 3, 4, 5].includes(columns) ? columns : 0,
  };
}
/** 平板不覆盖手机列数，历史页不覆盖另两个标签的目录模式。 */
export function saveShelfDisplay(
  storage: SortStorage,
  scope: Scope | 'history',
  mode?: FolderDisplay,
  columns?: number,
) {
  if (scope !== 'history' && mode)
    storage.set('bookshelf:' + scope + ':display', mode);
  if (columns !== undefined) storage.set('bookshelf:columns', String(columns));
  return readShelfDisplay(storage);
}
/** 按 Flutter 固定列数布局扣除左右各 10 点与列间 15 点。 */
export function shelfGrid(
  width: number,
  phone: boolean,
  detailed: boolean,
  columns: number,
  automatic: { columns: number; cardWidth: number },
) {
  return phone && !detailed && columns
    ? {
        columns,
        cardWidth: Math.max(0, (width - 20 - 15 * (columns - 1)) / columns),
      }
    : automatic;
}
