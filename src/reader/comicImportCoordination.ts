type Identity={source:string;comicId:string};
type Queue={withComicDeletion:<T>(source:string,comicId:string,work:(cancelRemaining:()=>Promise<void>)=>Promise<T>)=>Promise<T>};

/** 先停止并清理下载任务，再取得文件锁；顺序不能反过来，避免取消清理等待同一把锁。 */
export function coordinateComicImport<T>(options:{identity:Identity;queue:Queue;lock:<R>(source:string,comicId:string,work:()=>Promise<R>)=>Promise<R>;recover:()=>Promise<void>;write:()=>Promise<T>}):Promise<T>{
 const {identity,queue,lock,recover,write}=options;
 return queue.withComicDeletion(identity.source,identity.comicId,async cancel=>{await cancel();return lock(identity.source,identity.comicId,async()=>{await recover();return write();});});
}
