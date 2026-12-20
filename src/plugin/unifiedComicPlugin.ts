import {PluginInvocationError} from './bundleDispatcher';

/** 源 callUnifiedComicPlugin 所需的最小运行时接口。 */
export interface ComicPluginRuntime { call(path: string, args: unknown[]): Promise<unknown> }

/** 对应源 PluginUnauthorizedException，界面可用身份与提示打开登录流程。 */
export class PluginUnauthorizedError extends Error {
  readonly pluginId: string;
  constructor(pluginId: string, message: string) {
    super(message); this.name = 'PluginUnauthorizedError'; this.pluginId = pluginId;
  }
}

function unauthorized(error: unknown, fallbackPluginId: string): PluginUnauthorizedError | null {
  if (!(error instanceof PluginInvocationError)) return null;
  const firstLine = error.rawMessage.trim().split('\n')[0];
  const text = /(?:bundle:.*?cjs\]|source:.*?cjs\])\s*(\{.*\})/.exec(firstLine)?.[1] ?? firstLine;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const value = parsed as Record<string, unknown>;
    if (String(value.type ?? '') !== 'unauthorized') return null;
    const source = value.source == null ? '' : String(value.source).trim();
    const message = value.message == null ? '' : String(value.message).trim();
    return new PluginUnauthorizedError(source || fallbackPluginId, message || '登录过期，请重新登录');
  } catch { return null; }
}

export function normalizePluginId(raw: string): string {
  let value = raw.trim();
  while (value.length >= 2 && value.startsWith('(') && value.endsWith(')')) value = value.slice(1, -1).trim();
  return value;
}

/** 替换响应中已有的 source，避免插件返回的旧来源污染跨插件导航。 */
function normalizeSources(value: unknown, pluginId: string): unknown {
  if (Array.isArray(value)) return value.map(item => normalizeSources(item, pluginId));
  if (!value || typeof value !== 'object') return value;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) result[key] = key === 'source' ? pluginId : normalizeSources(item, pluginId);
  return result;
}

/** 对齐源请求 envelope 和登录错误；其余插件错误向上透传。 */
export class UnifiedComicPlugin implements ComicPluginRuntime {
  readonly pluginId: string;
  private readonly runtime: ComicPluginRuntime;
  constructor(pluginId: string, runtime: ComicPluginRuntime) {
    this.pluginId = normalizePluginId(pluginId);
    if (!this.pluginId) throw new Error('callUnifiedComicPlugin missing valid plugin identity');
    this.runtime = runtime;
  }
  async call(path: string, args: unknown[]): Promise<Record<string, unknown>> {
    const name = path.trim();
    if (!name) throw new Error('callUnifiedComicPlugin missing fnPath');
    const payload = args[0];
    if (args.length !== 1 || !payload || typeof payload !== 'object' || Array.isArray(payload)) throw new TypeError('插件请求必须是对象');
    const record = payload as Record<string, unknown>;
    let result: unknown;
    try { result = await this.runtime.call(name, [{...record, extern: record.extern ?? {}}]); }
    catch (error) { throw unauthorized(error, this.pluginId) ?? error; }
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new TypeError('插件返回格式错误');
    return normalizeSources(result, this.pluginId) as Record<string, unknown>;
  }
}
