export const localComicSource = 'zephyr_local_comic';

export function localComicEntry<T>(
  item: {source: string; comicId: string},
  read: (source: string, id: string) => T | null,
) {
  if (item.source.trim() !== localComicSource) return {kind: 'plugin'} as const;
  const record = read(localComicSource, item.comicId);
  return record ? {kind: 'offline', record} as const : {kind: 'missing'} as const;
}
