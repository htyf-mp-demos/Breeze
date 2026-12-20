import {BridgeBindings, type SandboxPort, type SyncBridgeRoute} from './bridgeBindings';
import {BridgeTasks, type BridgeRoute} from './bridgeTasks';
import {BundleDispatcher} from './bundleDispatcher';
import {TaskGroups} from './taskGroups';

/** HTYF QuickjsSandbox 上下文生命周期接口。 */
export interface RuntimeSandbox extends SandboxPort {
  createContext(id: string): boolean;
  disposeContext(id: string): void;
}

let nextRuntimeId = 0;

/**
 * 管理一个插件的隔离上下文、桥任务和 bundle 调用。
 * polyfills 必须按源运行时顺序提供，缺少宿主能力时不应启动真实插件。
 */
export class PluginRuntime {
  private readonly sandbox: RuntimeSandbox;
  private readonly contextId: string;
  private readonly pluginId: string;
  private readonly bindings: BridgeBindings;
  private readonly dispatcher: BundleDispatcher;
  private disposed = false;
  private readonly taskGroups = new TaskGroups();

  constructor(sandbox: RuntimeSandbox, pluginId: string, routes: ReadonlyMap<string, BridgeRoute>, polyfills: readonly string[], syncRoutes: ReadonlyMap<string, SyncBridgeRoute> = new Map()) {
    if (!pluginId.trim()) throw new Error('pluginId 不能为空');
    this.sandbox = sandbox;
    this.pluginId = pluginId;
    // 原生库对重复 ID 会销毁旧上下文；使用单调 ID 避免不同实例互相覆盖。
    this.contextId = `breeze-plugin-${++nextRuntimeId}`;
    const tasks = new BridgeTasks(routes);
    this.dispatcher = new BundleDispatcher(sandbox, this.contextId);
    const runtimeSyncRoutes = new Map(syncRoutes);
    runtimeSyncRoutes.set('runtime.is_task_group_cancelled', args => this.taskGroups.isCancelled(args[0]));
    this.bindings = new BridgeBindings(sandbox, this.contextId, tasks, error => {
      this.shutdown(error instanceof Error ? error : new Error(String(error)));
    }, (action, args) => this.dispatcher.handleAction(action, args), runtimeSyncRoutes);
    let created = false;
    try {
      if (!sandbox.createContext(this.contextId)) throw new Error('QuickJS 上下文创建失败');
      created = true;
      this.bindings.install();
      for (let i = 0; i < polyfills.length; i++) sandbox.evalCode(this.contextId, polyfills[i], `breeze-polyfill-${i}.js`);
      this.dispatcher.install();
    } catch (error) {
      this.bindings.dispose();
      this.dispatcher.dispose();
      if (created) sandbox.disposeContext(this.contextId);
      this.disposed = true;
      throw error;
    }
  }

  /** 安装或替换当前插件 bundle，失败时保留原 bundle。 */
  load(source: string): void {
    this.assertOpen();
    this.dispatcher.load(this.pluginId, source);
  }

  /** 调用插件函数；本层仅支持 JSON 结果。 */
  call(path: string, args: unknown[]): Promise<unknown> {
    this.assertOpen();
    return this.dispatcher.invoke(this.pluginId, path, args);
  }

  /** 图片调用返回原始字节及可用的 HTTP 状态；JSON 格式的数据不会被误认作图片。 */
  async callImage(path: string, args: unknown[], options?: {signal?: AbortSignal; taskGroupKey?: string}): Promise<{bytes: Uint8Array; statusCode: number | null; responseBodyLength: number | null}> {
    this.assertOpen();
    const key = options?.taskGroupKey ?? '';
    if (options?.signal?.aborted) throw new Error('下载已取消');
    this.taskGroups.begin(key);
    const pending = this.dispatcher.invoke(this.pluginId, path, args, true);
    const signal = options?.signal;
    const result = await (signal ? new Promise<unknown>((resolve, reject) => {
      const onAbort = () => { signal.removeEventListener('abort', onAbort); this.taskGroups.cancel(key); reject(new Error('下载已取消')); };
      signal.addEventListener('abort', onAbort, {once: true});
      if (signal.aborted) onAbort();
      pending.then(value => {signal.removeEventListener('abort', onAbort); resolve(value);}, error => {signal.removeEventListener('abort', onAbort); reject(error);});
    }) : pending) as {bytes: number[]; statusCode: number | null; responseBodyLength: number | null};
    return {...result, bytes: Uint8Array.from(result.bytes)};
  }

  /** 停止任务并释放上下文；允许重复调用。 */
  dispose(): void {
    this.shutdown(new Error('plugin runtime disposed'));
  }

  private shutdown(reason: Error): void {
    if (this.disposed) return;
    this.disposed = true;
    this.dispatcher.dispose(reason);
    this.bindings.dispose();
    this.sandbox.disposeContext(this.contextId);
  }

  private assertOpen(): void {
    if (this.disposed) throw new Error('plugin runtime disposed');
  }
}
