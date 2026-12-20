import type {RuntimeSandbox} from './pluginRuntime';

/** HTYF 宿主 JSI 全局对象的原始签名；注册回调会附带上下文 ID。 */
export interface NativeSandboxBinding {
  createContext(id: string): boolean;
  disposeContext(id: string): void;
  registerHostCallback(id: string, callback: (id: string, action: string, argsJson: string) => string | undefined): void;
  evalCode(id: string, code: string, filename: string): string | undefined;
  executePendingJobs(id: string): boolean;
}

/** 校验并封装宿主 JSI 全局对象；宿主未安装时明确抛错。 */
export function adaptNativeSandbox(binding: unknown): RuntimeSandbox {
  if (!binding || typeof binding !== 'object') throw new Error('HTYF QuickJS JSI 尚未安装');
  const candidate = binding as Partial<NativeSandboxBinding>;
  for (const name of ['createContext', 'disposeContext', 'registerHostCallback', 'evalCode', 'executePendingJobs'] as const) {
    if (typeof candidate[name] !== 'function') throw new Error(`HTYF QuickJS JSI 缺少 ${name}`);
  }
  const native = candidate as NativeSandboxBinding;
  return {
    createContext: id => native.createContext(id),
    disposeContext: id => native.disposeContext(id),
    registerHostCallback: (id, callback) => native.registerHostCallback(id, (_id, action, args) => callback(action, args)),
    evalCode: (id, code, filename) => native.evalCode(id, code, filename),
    executePendingJobs: id => native.executePendingJobs(id),
  };
}

/** 从当前宿主获取绑定；不提供空实现或伪造的执行结果。 */
export function getNativeSandbox(): RuntimeSandbox {
  return adaptNativeSandbox((globalThis as typeof globalThis & {QuickJSSandbox?: unknown}).QuickJSSandbox);
}
