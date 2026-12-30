import type { BatchStorage } from '../sync/recoverableBatch';
const key = 'storage:customExportPath:v1';
export function directoryLabel(uri: string) {
  const match = /^content:\/\/[\w.-]+\/tree\/([^/?#]+)\/?$/.exec(uri);
  if (!match) return '';
  try {
    const value = decodeURIComponent(match[1]);
    return /[\x00-\x1f]/.test(value) ? '' : value.trim();
  } catch {
    return '';
  }
}
export function exportDirectory(
  store: Pick<BatchStorage, 'set' | 'getString'>,
  pick: () => Promise<string | null>,
) {
  const read = () => {
    const uri = store.getString(key) || '';
    return directoryLabel(uri) ? uri : '';
  };
  return {
    read,
    clear: () => store.set(key, ''),
    choose: async () => {
      const uri = await pick();
      if (uri === null) return false;
      if (!directoryLabel(uri)) throw Error('Invalid directory');
      store.set(key, uri);
      return true;
    },
  };
}
