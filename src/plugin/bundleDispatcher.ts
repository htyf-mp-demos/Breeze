import type {SandboxPort} from './bridgeBindings';

type Pending = {resolve: (value: unknown) => void; reject: (reason: Error) => void};

/** 在隔离上下文中注册 CommonJS bundle 并以源端的 owner 语义调用函数。 */
export const BUNDLE_BOOTSTRAP = `(() => {
  const bundles = new Map();
  const safe = key => key !== '__proto__' && key !== 'prototype' && key !== 'constructor';
  globalThis.__breeze_bundle = {
    load(name, source) {
      const module = {exports: {}};
      const requireFn = typeof globalThis.require === 'function' ? globalThis.require.bind(globalThis) : undefined;
      new Function('module', 'exports', 'require', source)(module, module.exports, requireFn);
      let api = module.exports;
      if (api && typeof api === 'object' && api.default !== undefined) api = api.default;
      if (!api || (typeof api !== 'object' && typeof api !== 'function')) throw new TypeError('bundle must export object or function');
      bundles.set(String(name), api);
    },
    invoke(id, name, path, args, bytesMode) {
      Promise.resolve().then(async () => {
        let owner = bundles.get(name);
        if (!owner) throw new Error('bundle not found: ' + name);
        const parts = String(path).split('.').filter(Boolean);
        if (!parts.length) throw new TypeError('function path is empty');
        for (let i = 0; i < parts.length - 1; i++) {
          if (!safe(parts[i])) throw new TypeError('unsafe path segment: ' + parts[i]);
          owner = owner?.[parts[i]];
          if (owner == null) throw new Error('function path not found: ' + path);
        }
        const leaf = parts[parts.length - 1];
        if (!safe(leaf)) throw new TypeError('unsafe path segment: ' + leaf);
        if (typeof owner[leaf] !== 'function') throw new TypeError('target is not function: ' + path);
        return await owner[leaf].apply(owner, args);
      }).then(value => {
        if (bytesMode) {
          const original = value;
          if (value && typeof value === 'object' && Number.isSafeInteger(value.nativeBufferId)) {
            value = __native_buffer_take_typed(value.nativeBufferId);
          }
          let buffer, offset = 0, length;
          if (value instanceof ArrayBuffer) { buffer = value; length = value.byteLength; }
          else if (ArrayBuffer.isView(value)) { buffer = value.buffer; offset = value.byteOffset; length = value.byteLength; }
          else throw new TypeError('图片插件未返回二进制数据');
          const status = original?.httpStatusCode ?? original?.statusCode ?? buffer.__breezeHttpStatus ?? null;
          const bodyLength = original?.httpResponseBodyLength ?? original?.bodyLength ?? buffer.__breezeHttpBodyLength ?? null;
          value = {bytes: Array.from(new Uint8Array(buffer, offset, length)), statusCode: status, responseBodyLength: bodyLength};
        }
        __nativeCall('bundle.complete', JSON.stringify([id, true, value === undefined ? null : value]));
      }).catch(error => {
        const status = Number(error?.__breezeHttpStatusCode ?? error?.status ?? error?.response?.status);
        const bodyLength = Number(error?.__breezeHttpResponseBodyLength ?? error?.response?.data?.byteLength ?? error?.response?.data?.length);
        __nativeCall('bundle.complete', JSON.stringify([id, false, {message: String(error && (error.stack || error.message) || error), rawMessage: String(error && error.message != null ? error.message : error), statusCode: Number.isInteger(status) ? status : null, responseBodyLength: Number.isFinite(bodyLength) && bodyLength >= 0 ? Math.floor(bodyLength) : null}]));
      });
    },
    unload(name) { return bundles.delete(String(name)); },
  };
})();`;

/** 插件调用失败及源端 HTTP 诊断信息。 */
export class PluginInvocationError extends Error {
  readonly statusCode: number | null;
  readonly responseBodyLength: number | null;
  readonly rawMessage: string;
  constructor(message: string, statusCode: number | null, responseBodyLength: number | null, rawMessage = message) {
    super(message);
    this.statusCode = statusCode;
    this.responseBodyLength = responseBodyLength;
    this.rawMessage = rawMessage;
    this.name = 'PluginInvocationError';
  }
}

/**
 * 单个上下文的 bundle 调度器；bytesMode 用于图片二进制结果。
 * dispose 会拒绝尚未完成的调用，必须由上下文所有者在销毁前执行。
 */
export class BundleDispatcher {
  private readonly pending = new Map<number, Pending>();
  private nextId = 1;
  private disposed = false;
  private readonly sandbox: SandboxPort;
  private readonly contextId: string;

  constructor(sandbox: SandboxPort, contextId: string) {
    this.sandbox = sandbox;
    this.contextId = contextId;
  }

  /** 安装 dispatcher，要求上下文及 host callback 已就绪。 */
  install(): void {
    this.assertOpen();
    this.sandbox.evalCode(this.contextId, BUNDLE_BOOTSTRAP, 'breeze-bundle.js');
  }

  /** 加载 bundle；执行失败时保留先前同名 bundle。 */
  load(name: string, source: string): void {
    this.assertOpen();
    if (!name.trim()) throw new Error('bundle name is empty');
    this.sandbox.evalCode(this.contextId, `globalThis.__breeze_bundle.load(${JSON.stringify(name)}, ${JSON.stringify(source)})`, 'breeze-load.js');
  }

  /** 按点分路径调用 bundle 方法，结果按 JSON 返回。 */
  invoke(name: string, path: string, args: unknown[], bytesMode = false): Promise<unknown> {
    this.assertOpen();
    const serialized = JSON.stringify([name, path, args]);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {resolve, reject});
      try {
        this.sandbox.evalCode(this.contextId, `globalThis.__breeze_bundle.invoke(${id}, ...${serialized}, ${bytesMode})`, 'breeze-invoke.js');
        this.sandbox.executePendingJobs(this.contextId);
      } catch (error) {
        this.pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  /** 由 BridgeBindings 的扩展回调转发，返回是否识别该事件。 */
  handleAction(action: string, args: unknown[]): boolean {
    if (action !== 'bundle.complete') return false;
    const [id, ok, value] = args;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || typeof ok !== 'boolean') throw new Error('invalid bundle result');
    const pending = this.pending.get(id);
    if (!pending) return true;
    this.pending.delete(id);
    if (ok) pending.resolve(value);
    else {
      const details = value && typeof value === 'object' ? value as Record<string, unknown> : {};
      pending.reject(new PluginInvocationError(String(details.message ?? value), typeof details.statusCode === 'number' ? details.statusCode : null, typeof details.responseBodyLength === 'number' ? details.responseBodyLength : null, typeof details.rawMessage === 'string' ? details.rawMessage : String(details.message ?? value)));
    }
    return true;
  }

  /** 关闭时拒绝调用，避免宿主侧 Promise 永久悬挂。 */
  dispose(reason = new Error('plugin runtime disposed')): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const pending of this.pending.values()) pending.reject(reason);
    this.pending.clear();
  }

  private assertOpen(): void {
    if (this.disposed) throw new Error('plugin runtime disposed');
  }
}
