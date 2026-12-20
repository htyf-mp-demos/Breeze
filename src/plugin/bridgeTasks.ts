/** Breeze bridge 异步路由。处理器必须在 signal 中止时停止可取消的副作用。 */
export type BridgeRoute = (args: unknown[], signal: AbortSignal) => unknown | Promise<unknown>;

type Task = {controller: AbortController; result?: string};

/**
 * 每个插件上下文独立持有的异步桥任务池。
 * 返回 JSON 字符串以匹配源端 __host_call_start/try_take/drop 的协议。
 * dispose 会中止未完成任务；完成结果只可取一次。
 */
export class BridgeTasks {
  private readonly tasks = new Map<number, Task>();
  private nextId = 1;
  private disposed = false;
  private onSettled?: (id:number,name:string)=>void;

  private readonly routes: ReadonlyMap<string, BridgeRoute>;
  private readonly maxPending: number;

  constructor(routes: ReadonlyMap<string, BridgeRoute>, maxPending = 4096) {
    this.routes = routes;
    this.maxPending = maxPending;
  }

  /** 供宿主监听任务结束；不会改变现有查询协议。 */
  setSettledListener(listener:(id:number,name:string)=>void){this.onSettled=listener;}

  /** 启动一个已注册路由。参数必须是 JSON 数组。 */
  start(name: string, argsJson: string): string {
    if (this.disposed) return failure('BRIDGE_CALL_FAILED', '插件运行时已关闭', name);
    const route = this.routes.get(name);
    if (!route) return failure('BRIDGE_ROUTE_DENIED', `未注册桥接路由: ${name}`, name);
    if (this.tasks.size >= this.maxPending) return failure('BRIDGE_PENDING_FULL', '桥接任务队列已满', name);
    let args: unknown;
    try { args = JSON.parse(argsJson); } catch { return failure('BRIDGE_CALL_FAILED', '桥接参数不是有效 JSON', name); }
    if (!Array.isArray(args)) return failure('BRIDGE_CALL_FAILED', '桥接参数必须是数组', name);
    const id = this.nextId++;
    const task: Task = {controller: new AbortController()};
    this.tasks.set(id, task);
    // 回调发生在同步 JSI 调用返回后，避免从 host callback 重入 QuickJS。
    Promise.resolve().then(() => {
      if (task.controller.signal.aborted) return undefined;
      return route(args as unknown[], task.controller.signal);
    }).then(data => {
      if (this.tasks.get(id) === task) {task.result = JSON.stringify({ok: true, data: data ?? null});this.onSettled?.(id,name);}
    }).catch(error => {
      if (this.tasks.get(id) === task) {task.result = failure('BRIDGE_CALL_FAILED', error instanceof Error ? error.message : String(error), name);this.onSettled?.(id,name);}
    });
    return JSON.stringify({ok: true, data: {id}});
  }

  /** 查询已完成结果并移除它；等待中的任务不会被移除。 */
  tryTake(id: number): string {
    const task = this.tasks.get(id);
    if (!task) return JSON.stringify({ok: false, error: '请求 ID 不存在'});
    if (task.result === undefined) return JSON.stringify({ok: true, done: false});
    this.tasks.delete(id);
    return JSON.stringify({ok: true, done: true, result: task.result});
  }

  /** 丢弃任务并通知处理器取消；重复丢弃返回 false。 */
  drop(id: number): string {
    const task = this.tasks.get(id);
    if (task) { this.tasks.delete(id); task.controller.abort(); }
    return JSON.stringify({ok: true, dropped: !!task});
  }

  /** 关闭上下文时中止并清空全部任务。 */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const task of this.tasks.values()) task.controller.abort();
    this.tasks.clear();
    this.onSettled=undefined;
  }
}

function failure(code: string, message: string, name: string): string {
  return JSON.stringify({ok: false, errorInfo: {code, message, details: {name}}});
}
