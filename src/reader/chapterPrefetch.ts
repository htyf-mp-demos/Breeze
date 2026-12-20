export type ChapterPrefetchStatus='hidden'|'loading'|'ready'|'error';
/** 会话内章节快照缓存：共享请求，报告预取状态，清空后忽略旧请求。 */
export class ChapterPrefetch<T> {
  private readonly values=new Map<string,T>();
  private readonly pending=new Map<string,Promise<T>>();
  private readonly failed=new Set<string>();
  private readonly listeners=new Set<()=>void>();
  private generation=0;
  constructor(private readonly limit=4,private readonly shouldCache:(value:T)=>boolean=()=>true){}
  subscribe(listener:()=>void):()=>void{this.listeners.add(listener);return()=>{this.listeners.delete(listener);};}
  private notify():void{for(const listener of this.listeners)listener();}
  status(key:string):ChapterPrefetchStatus{return this.pending.has(key)?'loading':this.values.has(key)?'ready':this.failed.has(key)?'error':'hidden';}
  clear(){this.generation++;this.values.clear();this.pending.clear();this.failed.clear();this.notify();}
  get(key:string,load:()=>Promise<T>):Promise<T> {
    if(this.values.has(key)){const value=this.values.get(key)!;this.values.delete(key);this.values.set(key,value);return Promise.resolve(value);}
    const existing=this.pending.get(key);if(existing)return existing;
    const generation=this.generation;this.failed.delete(key);
    const request=Promise.resolve().then(load).then(value=>{
      if(this.generation===generation){if(this.limit>0&&this.shouldCache(value)){this.values.set(key,value);while(this.values.size>this.limit)this.values.delete(this.values.keys().next().value!);}else if(!this.shouldCache(value)){this.failed.add(key);while(this.failed.size>32)this.failed.delete(this.failed.values().next().value!);}}
      return value;
    },error=>{if(this.generation===generation){this.failed.add(key);while(this.failed.size>32)this.failed.delete(this.failed.values().next().value!);}throw error;}).finally(()=>{if(this.pending.get(key)===request){this.pending.delete(key);this.notify();}});
    this.pending.set(key,request);this.notify();return request;
  }
}
/** 实际加载状态优先，预取状态只用于下一章边界。 */
export function chapterBoundaryStatus(direction:'previous'|'next',loadStatus:string,prefetched:ChapterPrefetchStatus):ChapterPrefetchStatus {
  if(loadStatus.startsWith('加载'))return 'loading';
  if(loadStatus.includes('失败'))return 'error';
  return direction==='next'?prefetched:'hidden';
}
