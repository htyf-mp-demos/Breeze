import {PluginRuntime, type RuntimeSandbox} from './pluginRuntime';
import {PluginCache} from './cacheRoutes';
import {createPluginConfigRoutes, type StringStorage} from './configRoutes';
import {HTTP_BOOTSTRAP, HTTP_ROUTE, createHttpRoute} from './httpBridge';
import {createAsyncCryptoRoutes} from './asyncCryptoRoutes';
import {CRYPTO_BOOTSTRAP, createCryptoRoutes, type CryptoBackend} from './cryptoBridge';
import {BREEZE_XML} from './breezeXmlRuntime';
import {BREEZE_REGEX} from './breezeRegexRuntime';
import {SOURCE_POLYFILLS} from './sourcePolyfills.generated';
import {FFLATE_RUNTIME} from './fflateRuntime.generated';
import {PluginInvocationError} from './bundleDispatcher';
import type {BridgeRoute} from './bridgeTasks';
import {openccRoute} from './openccRoute';

/** QuickJS 的 stack 可能没有错误正文，应使用桥接保留的原始消息。 */
export function isMissingPluginInit(error:unknown):boolean {
  const detail=error instanceof PluginInvocationError?error.rawMessage:error instanceof Error?error.message:'';
  return detail.includes('target is not function: init');
}

/**
 * 安装图源 bundle 并运行其 init。仅缺少 init 方法时按源端行为忽略；其余错误会释放上下文并传播。
 * 当前仍缺少完整网络策略和其他宿主路由，二进制操作尚需真机验证。
 */
export async function openPluginRuntime(options: {
  sandbox: RuntimeSandbox;
  pluginId: string;
  bundle: string;
  storage: StringStorage;
  cache: PluginCache;
  fetchImpl?: typeof fetch;
  crypto?: CryptoBackend;
  initialize?: boolean;
  hostRoutes?: ReadonlyMap<string,BridgeRoute>;
  signal?: AbortSignal;
}): Promise<PluginRuntime> {
  if(options.signal?.aborted)throw new Error('图源初始化已取消');
  const routes = new Map(createPluginConfigRoutes(options.storage, options.pluginId));
  routes.set(HTTP_ROUTE, createHttpRoute(options.fetchImpl));
  routes.set('opencc.convert', openccRoute);
  if(options.hostRoutes)for(const [name,route] of options.hostRoutes)routes.set(name,route);
  if (options.crypto) for (const [name, route] of createAsyncCryptoRoutes(options.crypto)) routes.set(name, route);
  const syncRoutes = new Map(options.cache.routes(options.pluginId));
  if (options.crypto) for (const [name, route] of createCryptoRoutes(options.crypto)) syncRoutes.set(name, route);
  const polyfills = [BREEZE_XML, BREEZE_REGEX, FFLATE_RUNTIME, HTTP_BOOTSTRAP, ...(options.crypto ? [CRYPTO_BOOTSTRAP] : []), ...SOURCE_POLYFILLS];
  const runtime = new PluginRuntime(options.sandbox, options.pluginId, routes, polyfills, syncRoutes);
  const onAbort=()=>runtime.dispose();
  options.signal?.addEventListener('abort',onAbort,{once:true});
  try {
    if(options.signal?.aborted)throw new Error('图源初始化已取消');
    runtime.load(options.bundle);
    try { if(options.initialize!==false) await runtime.call('init', [{}]); }
    catch (error) {
      if (!isMissingPluginInit(error)) throw error;
    }
    if(options.signal?.aborted)throw new Error('图源初始化已取消');
    return runtime;
  } catch (error) {
    runtime.dispose();
    throw error;
  } finally {options.signal?.removeEventListener('abort',onAbort);}
}
