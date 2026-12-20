import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
import type {WebLoginConfig} from '../plugin/webLogin';

/** 登录运行时不属于可序列化的导航参数；会话随页面关闭而销毁。 */
export interface WebLoginSession {
  config: WebLoginConfig;
  plugin: ComicPluginRuntime;
  onComplete: (message: string) => void;
  onDispose: () => void;
}

let nextId = 0;
const sessions = new Map<number, WebLoginSession>();

/** 登记页面会话并返回可安全放入路由参数的标识。 */
export function createWebLoginSession(session: WebLoginSession): number {
  const id = ++nextId;
  sessions.set(id, session);
  return id;
}

/** 读取当前会话；返回后或取消后不再可用。 */
export function getWebLoginSession(id: number): WebLoginSession | undefined {
  return sessions.get(id);
}

/** 页面返回时释放运行时引用，重复调用不会再次触发清理。 */
export function disposeWebLoginSession(id: number): void {
  const session = sessions.get(id);
  if (!session) return;
  sessions.delete(id);
  session.onDispose();
}

/** 仅允许仍然打开的登录页完成一次同步，防止异步结果在返回后生效。 */
export function completeWebLoginSession(id: number, message: string): void {
  const session = sessions.get(id);
  if (!session) return;
  disposeWebLoginSession(id);
  session.onComplete(message);
}
