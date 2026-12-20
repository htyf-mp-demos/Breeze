import type {BridgeRoute} from './bridgeTasks';

/** 同步字符串存储接口，与独立命名空间 MMKV 的 getString/set 对应。 */
export interface StringStorage {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
}

/** 创建指定插件的配置桥路由；存储实例必须使用应用独有的稳定 ID。 */
export function createPluginConfigRoutes(storage: StringStorage, pluginId: string): ReadonlyMap<string, BridgeRoute> {
  const storageKey = `plugin-config:${encodeURIComponent(pluginId)}`;
  function objectMap(): Record<string, unknown> {
    const raw = storage.getString(storageKey);
    if (!raw) return Object.create(null) as Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Object.assign(Object.create(null), parsed) as Record<string, unknown>;
      }
    } catch { /* 源端对损坏配置回退为空对象。 */ }
    return Object.create(null) as Record<string, unknown>;
  }
  function decode(value: string): unknown {
    if (!value.trim()) return value;
    try { return JSON.parse(value); } catch { return value; }
  }
  function text(value: unknown): string {
    if (typeof value !== 'string') throw new TypeError('插件配置参数必须是字符串');
    return value;
  }
  return new Map<string, BridgeRoute>([
    ['save_plugin_config', args => {
      const key = text(args[0]);
      const value = text(args[1]);
      const data = objectMap();
      if (key) data[key] = decode(value);
      storage.set(storageKey, JSON.stringify(data));
      // Dart 回调返回 JSON 文本，Rust 会将该文本作为 bridge 的字符串数据。
      return '{"ok":true}';
    }],
    ['load_plugin_config', args => {
      const key = text(args[0]);
      const fallback = text(args[1]);
      const data = objectMap();
      const value = key ? (data[key] ?? decode(fallback)) : data;
      return JSON.stringify({ok: true, value});
    }],
  ]);
}
