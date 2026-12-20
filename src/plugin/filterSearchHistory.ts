import { Converter } from '../../vendor/opencc/full';
let simplify: ((value: string) => string) | undefined;
/** 搜索历史和目录路径使用同一套繁简、大小写归一化。 */
export const normalizeSearchText = (text: string) =>
  (simplify ??= Converter({ from: 't', to: 'cn' }))(text.trim().toLowerCase());
/** 与原版一致，繁简、大小写无关，前缀优先，同组保留当前时间顺序。 */
export function filterSearchHistory(history: string[], keyword: string) {
  if (!keyword.trim()) return history;
  const query = normalizeSearchText(keyword),
    prefix: string[] = [],
    other: string[] = [];
  for (const value of history) {
    const text = normalizeSearchText(value);
    if (text.startsWith(query)) prefix.push(value);
    else if (text.includes(query)) other.push(value);
  }
  return prefix.concat(other);
}
