/** 每个运行时最多释放一次，避免异步切换与组件卸载同时完成时重复释放。 */
export class RuntimeDisposer<T extends {dispose:()=>void}>{
 private readonly disposed=new WeakSet<T>();
 dispose(runtime:T|null|undefined):void{if(!runtime||this.disposed.has(runtime))return;this.disposed.add(runtime);runtime.dispose();}
}
