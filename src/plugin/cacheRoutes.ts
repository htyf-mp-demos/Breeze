import type {SyncBridgeRoute} from './bridgeBindings';

type Entry = {json: string; expiresAt: number};
const MAX_BYTES = 500 * 1024;
const TTL_MS = 30 * 60 * 1000;

/** 进程内图源缓存；跨运行时实例共享本对象，按插件 ID 隔离。 */
export class PluginCache {
  private readonly entries = new Map<string, Map<string, Entry>>();
  private readonly now: () => number;

  clearPlugin(id:string){this.entries.get(id)?.clear();this.entries.delete(id);}
  constructor(now: () => number = Date.now) { this.now = now; }

  /** 建立同步缓存路由；调用者须将其提供给运行时的 syncRoutes。 */
  routes(pluginId: string): ReadonlyMap<string, SyncBridgeRoute> {
    let scoped = this.entries.get(pluginId);
    if (!scoped) { scoped = new Map(); this.entries.set(pluginId, scoped); }
    const entries = scoped;
    const key = (value: unknown) => {
      if (typeof value !== 'string') throw new TypeError('缓存 key 必须是字符串');
      return value;
    };
    const write = (cacheKey: string, value: unknown): boolean => {
      const json = JSON.stringify(value ?? null);
      if (utf8Length(json) > MAX_BYTES) return false;
      entries.set(cacheKey, {json, expiresAt: this.now() + TTL_MS});
      return true;
    };
    const get: SyncBridgeRoute = args => {
      const entry = entries.get(key(args[0]));
      return entry ? JSON.parse(entry.json) : (args[1] ?? null);
    };
    const set: SyncBridgeRoute = args => write(key(args[0]), args[1]);
    return new Map<string, SyncBridgeRoute>([
      ['cache.get', get], ['cache.get.sync', get],
      ['cache.set', set], ['cache.set.sync', set],
      ['cache.set_if_absent', args => {
        const cacheKey = key(args[0]);
        return entries.has(cacheKey) ? false : write(cacheKey, args[1]);
      }],
      ['cache.compare_and_set', args => {
        const cacheKey = key(args[0]);
        const entry = entries.get(cacheKey);
        return entry && jsonEqual(JSON.parse(entry.json), args[1] ?? null)
          ? write(cacheKey, args[2]) : false;
      }],
      ['cache.delete', args => entries.delete(key(args[0]))],
    ]);
  }

  /** 源端按周期回收过期项，而不是在读取时即时清理。 */
  collectExpired(): number {
    let count = 0;
    const now = this.now();
    for (const entries of this.entries.values()) {
      for (const [key, entry] of entries) {
        if (entry.expiresAt <= now) { entries.delete(key); count++; }
      }
    }
    return count;
  }
}

function utf8Length(value: string): number {
  let size = 0;
  for (const char of value) {
    const point = char.codePointAt(0)!;
    size += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
  }
  return size;
}

// serde_json 对象比较忽略键顺序，数组保留顺序。
function jsonEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => jsonEqual(v, b[i]));
  }
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(k => Object.prototype.hasOwnProperty.call(right, k) && jsonEqual(left[k], right[k]));
}
