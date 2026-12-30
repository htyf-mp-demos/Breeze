import type { StringStorage } from '../plugin/configRoutes';

export const cacheLimits = [512, 1024, 2048, 4096, 8192, 16384].map(
  mb => mb * 1024 * 1024,
);
export const limitLabel = (bytes: number) =>
  bytes === cacheLimits[0] ? '512 MB' : bytes / 2 ** 30 + ' GB';
export function cacheSizeText(bytes: number) {
  if (bytes >= 2 ** 30) return (bytes / 2 ** 30).toFixed(2) + ' GB';
  if (bytes >= 2 ** 20) return (bytes / 2 ** 20).toFixed(1) + ' MB';
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return bytes + ' B';
}
export type CacheSettings = { cacheSizeLimit: number; autoCleanCache: boolean };
const settingKey = 'reader:cacheSetting:v1',
  pendingKey = 'reader:needCleanCache';
const defaults = { cacheSizeLimit: 2 ** 30, autoCleanCache: true };
function normalize(value: Partial<CacheSettings>): CacheSettings {
  return {
    cacheSizeLimit:
      value.cacheSizeLimit !== undefined &&
      cacheLimits.includes(value.cacheSizeLimit)
        ? value.cacheSizeLimit
        : defaults.cacheSizeLimit,
    autoCleanCache: value.autoCleanCache !== false,
  };
}
type Entry = {
  name: string;
  path: string;
  size: number;
  isFile: () => boolean;
  isDirectory: () => boolean;
};
export type CacheFiles = {
  root: () => string;
  exists: (path: string) => Promise<boolean>;
  list: (path: string) => Promise<readonly Entry[]>;
  remove: (path: string) => Promise<boolean>;
};
function safeName(name: string) {
  return !!name && name !== '.' && name !== '..' && !/[\\/\0]/.test(name);
}
// Never walk the shared host cache root, import staging area or offline downloads.
export async function scanImageCache(files: CacheFiles, clear = false) {
  const root = files.root().replace(/\/+$/, '');
  if (!root.startsWith('/') || !root.slice(1).split('/').every(safeName))
    throw Error('缓存路径不可用');
  const stack = ['images', 'comment-avatars'].map(
    name => root + '/breeze/' + name,
  );
  let bytes = 0,
    failures = 0;
  while (stack.length) {
    const dir = stack.pop()!;
    if (!(await files.exists(dir))) continue;
    const entries = await files.list(dir);
    const batch: string[] = [];
    const flush = async () => {
      const paths = batch.splice(0);
      await Promise.all(
        paths.map(async path => {
          try {
            await files.remove(path);
          } catch {
            failures++;
          }
        }),
      );
    };
    for (const entry of entries) {
      if (
        !safeName(entry.name) ||
        entry.name === 'sentry' ||
        entry.path !== dir + '/' + entry.name
      )
        continue;
      if (entry.isDirectory()) {
        stack.push(entry.path);
        continue;
      }
      // AssetFiles writes a temporary sibling before moving the completed file.
      if (!entry.isFile() || /\.part\..+\.\d+\.\d+$/.test(entry.name)) continue;
      if (Number.isFinite(entry.size) && entry.size > 0) bytes += entry.size;
      if (clear) {
        batch.push(entry.path);
        if (batch.length === 6) await flush();
      }
    }
    if (batch.length) await flush();
  }
  if (failures) throw Error('缓存文件清理失败');
  return bytes;
}

export class CacheManager {
  private tail = Promise.resolve();
  constructor(
    private readonly storage: StringStorage,
    private readonly files: CacheFiles,
  ) {}
  private serial<T>(work: () => Promise<T>) {
    const result = this.tail.then(work);
    this.tail = result.then(
      () => {},
      () => {},
    );
    return result;
  }
  read(): CacheSettings {
    try {
      return normalize(JSON.parse(this.storage.getString(settingKey) || '{}'));
    } catch {
      return { ...defaults };
    }
  }
  save(patch: Partial<CacheSettings>) {
    const previous = this.read();
    const next = normalize({ ...previous, ...patch });
    this.storage.set(settingKey, JSON.stringify(next));
    if (!next.autoCleanCache || previous.cacheSizeLimit !== next.cacheSizeLimit)
      this.storage.set(pendingKey, 'false');
    return next;
  }
  get pending() {
    return (
      this.storage.getString(pendingKey) === 'true' &&
      this.read().autoCleanCache
    );
  }
  measure() {
    return this.serial(() => scanImageCache(this.files));
  }
  clear() {
    return this.serial(async () => {
      await scanImageCache(this.files, true);
      this.storage.set(pendingKey, 'false');
    });
  }
  // Flutter checks size after the first frame and consumes that decision on the next launch.
  async checkLimit() {
    return this.serial(async () => {
      if (!this.read().autoCleanCache) return;
      const size = await scanImageCache(this.files);
      const { autoCleanCache, cacheSizeLimit } = this.read();
      this.storage.set(
        pendingKey,
        String(autoCleanCache && size >= cacheSizeLimit),
      );
    });
  }
  clearAtStartup() {
    return this.serial(async () => {
      if (!this.pending) return;
      await scanImageCache(this.files, true);
      this.storage.set(pendingKey, 'false');
    });
  }
}
