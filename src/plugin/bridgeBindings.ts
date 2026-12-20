import type {BridgeTasks} from './bridgeTasks';

/** 同步桥路由必须立即返回可 JSON 序列化的值。 */
export type SyncBridgeRoute = (args: unknown[]) => unknown;

/** 宿主 QuickjsSandbox 提供的同步调用接口，方便替换为测试实现。 */
export interface SandboxPort {
  registerHostCallback(id: string, callback: (action: string, argsJson: string) => string | undefined): void;
  evalCode(id: string, code: string, filename: string): string | undefined;
  executePendingJobs(id: string): boolean;
}

/** 在 QuickJS 中建立源 bridge 使用的三个异步入口与定时器。 */
export const BRIDGE_BOOTSTRAP = `(() => {
  const timers = new Map();
  let nextTimer = 1;
  globalThis.__host_call_route_mode = name => __nativeCall('bridge.mode', JSON.stringify([name]));
  globalThis.__host_call = (name, args) => __nativeCall('bridge.sync', JSON.stringify([name, args]));
  globalThis.__host_call_start = (name, args) => __nativeCall('bridge.start', JSON.stringify([name, args]));
  globalThis.__host_call_try_take = id => __nativeCall('bridge.take', JSON.stringify([id]));
  globalThis.__host_call_drop = id => __nativeCall('bridge.drop', JSON.stringify([id]));
  globalThis.setTimeout = (fn, delay, ...args) => {
    if (typeof fn !== 'function') throw new TypeError('timer callback must be a function');
    const id = nextTimer++;
    timers.set(id, {fn, args});
    __nativeCall('timer.start', JSON.stringify([id, Number(delay) || 0]));
    return id;
  };
  globalThis.clearTimeout = id => {
    timers.delete(id);
    __nativeCall('timer.cancel', JSON.stringify([id]));
  };
  globalThis.__breeze_fire_timer = id => {
    const timer = timers.get(id);
    if (!timer) return;
    timers.delete(id);
    timer.fn(...timer.args);
  };
})();`;

/**
 * 将单个 QuickJS 上下文的 host callback 连接到桥任务池和外部计时器。
 * 调用 dispose 后会清除计时器及任务；须在销毁 QuickJS 上下文之前调用。
 */
export class BridgeBindings {
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private disposed = false;
  private readonly notifications = new Set<ReturnType<typeof setTimeout>>();
  private readonly sandbox: SandboxPort;
  private readonly contextId: string;
  private readonly tasks: BridgeTasks;
  private readonly onError: (error: unknown) => void;
  private readonly onAction?: (action: string, args: unknown[]) => boolean;
  private readonly syncRoutes: ReadonlyMap<string, SyncBridgeRoute>;

  constructor(sandbox: SandboxPort, contextId: string, tasks: BridgeTasks, onError: (error: unknown) => void, onAction?: (action: string, args: unknown[]) => boolean, syncRoutes: ReadonlyMap<string, SyncBridgeRoute> = new Map()) {
    this.sandbox = sandbox;
    this.contextId = contextId;
    this.tasks = tasks;
    this.onError = onError;
    this.onAction = onAction;
    this.syncRoutes = syncRoutes;
  }

  /** 上下文创建完成后安装；异常会传给调用者，不会伪造成功。 */
  install(): void {
    if (this.disposed) throw new Error('bridge bindings disposed');
    this.tasks.setSettledListener((id,name)=>{
      if(name!=='__breeze.http'||this.disposed)return;
      const timer=setTimeout(()=>{
        this.notifications.delete(timer);if(this.disposed)return;
        try{this.sandbox.evalCode(this.contextId,`globalThis.__breeze_http_task_ready?.(${id})`,'breeze-http-ready.js');this.sandbox.executePendingJobs(this.contextId);}catch(error){this.onError(error);}
      },0);
      this.notifications.add(timer);
    });
    this.sandbox.registerHostCallback(this.contextId, (action, raw) => this.dispatch(action, raw));
    this.sandbox.evalCode(this.contextId, BRIDGE_BOOTSTRAP, 'breeze-bridge-bootstrap.js');
  }

  private dispatch(action: string, raw: string): string | undefined {
    if (this.disposed) throw new Error('bridge bindings disposed');
    const args: unknown = JSON.parse(raw);
    if (!Array.isArray(args)) throw new Error('invalid bridge arguments');
    switch (action) {
      case 'bridge.mode':
        return typeof args[0] === 'string' && this.syncRoutes.has(args[0]) ? 'sync' : 'async';
      case 'bridge.sync': {
        const name = args[0];
        try {
          if (typeof name !== 'string' || typeof args[1] !== 'string') throw new Error('invalid sync bridge call');
          const route = this.syncRoutes.get(name);
          if (!route) throw new Error(`同步桥接路由不可用: ${name}`);
          const params: unknown = JSON.parse(args[1]);
          if (!Array.isArray(params)) throw new Error('桥接参数必须是数组');
          return JSON.stringify({ok: true, data: route(params) ?? null});
        } catch (error) {
          return JSON.stringify({ok: false, errorInfo: {code: 'BRIDGE_CALL_FAILED', message: error instanceof Error ? error.message : String(error)}});
        }
      }
      case 'bridge.start':
        if (typeof args[0] !== 'string' || typeof args[1] !== 'string') throw new Error('invalid bridge start');
        return this.tasks.start(args[0], args[1]);
      case 'bridge.take': return this.tasks.tryTake(this.timerId(args[0]));
      case 'bridge.drop': return this.tasks.drop(this.timerId(args[0]));
      case 'timer.start': {
        const id = this.timerId(args[0]);
        const delay = Number(args[1]);
        if (!Number.isFinite(delay)) throw new Error('invalid timer delay');
        if (this.timers.has(id)) throw new Error('duplicate timer id');
        const timer = setTimeout(() => {
          this.timers.delete(id);
          if (this.disposed) return;
          try {
            this.sandbox.evalCode(this.contextId, `globalThis.__breeze_fire_timer(${id})`, 'breeze-timer.js');
            this.sandbox.executePendingJobs(this.contextId);
          } catch (error) { this.onError(error); }
        }, Math.max(0, Math.min(delay, 2147483647)));
        this.timers.set(id, timer);
        return undefined;
      }
      case 'timer.cancel': {
        const id = this.timerId(args[0]);
        const timer = this.timers.get(id);
        if (timer !== undefined) clearTimeout(timer);
        this.timers.delete(id);
        return undefined;
      }
      default:
        if (this.onAction?.(action, args)) return undefined;
        throw new Error(`unknown bridge action: ${action}`);
    }
  }

  private timerId(value: unknown): number {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) throw new Error('invalid id');
    return value;
  }

  /** 中断未完成任务和计时器。 */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    for(const timer of this.notifications)clearTimeout(timer);
    this.notifications.clear();
    this.tasks.dispose();
  }
}
