import type { MainTab } from '../navigation/MainNavigation';
import type { HistoryStorage } from '../reader/readHistory';

/** 与 Flutter welcomePageNum 一致，即使标签被隐藏也不重新编号。 */
export const mainOrder: readonly MainTab[] = [
  'home',
  'cloud',
  'shelf',
  'discover',
  'more',
];
const key = 'behavior:welcomePageNum';
export function visibleTabs(storage: HistoryStorage) {
  return mainOrder.filter(
    tab =>
      !['home', 'cloud'].includes(tab) ||
      storage.getString('appearance:tab:' + tab) !== 'false',
  );
}
export function setTabVisible(
  storage: HistoryStorage,
  tab: 'home' | 'cloud',
  show: boolean,
) {
  storage.set('appearance:tab:' + tab, String(show));
}
/** 隐藏的入口先向前查找，前面没有可见项则使用第一项。 */
export function normalizeTab(tab: MainTab, visible: readonly MainTab[]) {
  const index = mainOrder.indexOf(tab);
  for (let i = index; i >= 0; i--)
    if (visible.includes(mainOrder[i])) return mainOrder[i];
  return visible[0] ?? 'shelf';
}
export function startupTab(storage: HistoryStorage) {
  return normalizeTab(
    mainOrder[Number(storage.getString(key))] ?? 'home',
    visibleTabs(storage),
  );
}
export function setStartupTab(storage: HistoryStorage, tab: MainTab) {
  storage.set(key, String(mainOrder.indexOf(tab)));
}
