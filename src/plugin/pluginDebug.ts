import type { StringStorage } from './configRoutes';
import { withNetworkTimeout } from './networkTimeout';
import { decodePluginScriptBytes } from './pluginScriptBytes';
import { normalizePluginId } from './unifiedComicPlugin';

export type PluginDebug = { enabled: boolean; url: string };
const key = (id: string) =>
  'reader:pluginDebug:v1:' + encodeURIComponent(normalizePluginId(id));
export function readPluginDebug(
  storage: StringStorage,
  id: string,
): PluginDebug {
  try {
    const value = JSON.parse(storage.getString(key(id)) || '{}');
    return {
      enabled: value.enabled === true,
      url: typeof value.url === 'string' ? value.url.trim() : '',
    };
  } catch {
    return { enabled: false, url: '' };
  }
}
export function writePluginDebug(
  storage: StringStorage,
  id: string,
  value: PluginDebug,
) {
  const url = value.url.trim();
  if (url) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw Error('请输入有效的 HTTP 或 HTTPS 调试地址');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname)
      throw Error('请输入有效的 HTTP 或 HTTPS 调试地址');
  }
  storage.set(key(id), JSON.stringify({ enabled: value.enabled, url }));
}
export function clearPluginDebug(storage: StringStorage, id: string) {
  const k = key(id);
  if (storage.getString(k)) storage.set(k, '');
}
export async function resolveDebugBundle(options: {
  storage: StringStorage;
  id: string;
  bundle: string;
  signal?: AbortSignal;
  inspect: (bundle: string, signal?: AbortSignal) => Promise<unknown>;
  fetchImpl?: typeof fetch;
  report: (error: unknown) => void;
  timeoutMs?: number;
}) {
  const { storage, id, bundle, signal, inspect, report } = options;
  const config = readPluginDebug(storage, id);
  if (!config.enabled || !config.url) return bundle;
  const cancelled = () => {
    if (signal?.aborted) throw Error('图源初始化已取消');
  };
  cancelled();
  try {
    const url = new URL(config.url);
    if (!['http:', 'https:'].includes(url.protocol))
      throw Error('调试地址无效');
    const script = await withNetworkTimeout(async timeout => {
      const controller = new AbortController(),
        abort = () => controller.abort();
      signal?.addEventListener('abort', abort);
      timeout.addEventListener('abort', abort);
      try {
        const response = await (options.fetchImpl ?? fetch)(config.url, {
          signal: controller.signal,
        });
        if (!response.ok) throw Error('HTTP ' + response.status);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length > 8 * 1024 * 1024) throw Error('调试脚本超过 8 MiB');
        return decodePluginScriptBytes(
          bytes,
          url.pathname.toLowerCase().endsWith('.br'),
        ).trim();
      } finally {
        signal?.removeEventListener('abort', abort);
        timeout.removeEventListener('abort', abort);
      }
    }, options.timeoutMs ?? 15000);
    cancelled();
    if (
      !script ||
      script.length > 8 * 1024 * 1024 ||
      /^\s*<(!doctype|html)/i.test(script)
    )
      throw Error('调试脚本无效');
    const info = (await inspect(script, signal)) as {
      uuid?: string;
      data?: { uuid?: string };
    };
    const actual = normalizePluginId(
      String(info?.uuid || info?.data?.uuid || ''),
    );
    if (!actual || actual !== normalizePluginId(id))
      throw Error('调试插件 ID 不一致');
    cancelled();
    const next = readPluginDebug(storage, id);
    if (!next.enabled || next.url !== config.url) return bundle;
    return script;
  } catch (error) {
    cancelled();
    report(error);
    return bundle;
  }
}
