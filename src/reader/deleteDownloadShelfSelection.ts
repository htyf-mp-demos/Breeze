import type {FolderShelfStore} from './folderShelfStore';
import type {OfflineComic} from './offlineLibrary';
import type {DownloadDeleteSelection} from './downloadShelfDeletePlan';

type Comic={source:string;comicId:string};
type Queue={withComicDeletion:<T>(source:string,comicId:string,operation:(cancel:()=>Promise<void>)=>Promise<T>)=>Promise<T>};
/** 持有全部待清理漫画的队列锁，提交引用/记录批次后再清理文件。 */
export async function deleteDownloadShelfSelection(options:{store:FolderShelfStore;items:readonly OfflineComic[];selection:DownloadDeleteSelection;queue:Queue;removeFiles:(comic:Comic)=>Promise<void>}):Promise<void>{
 const plan=options.store.prepareDownloadDeletion(options.items,options.selection),orphans=[...plan.orphanComics].sort((a,b)=>JSON.stringify([a.source,a.comicId]).localeCompare(JSON.stringify([b.source,b.comicId])));
 const run=async(index:number,cancels:(()=>Promise<void>)[]):Promise<void>=>{
  if(index<orphans.length){const item=orphans[index];return options.queue.withComicDeletion(item.source,item.comicId,cancel=>run(index+1,[...cancels,cancel]));}
  for(const cancel of cancels)await cancel();
  plan.commit();
  const failures:string[]=[];
  for(const item of orphans)try{await options.removeFiles(item);}catch(error){failures.push(error instanceof Error?error.message:String(error));}
  if(failures.length)throw new Error(`下载记录已删除，但 ${failures.length} 本漫画的文件清理失败：${failures[0]}`);
 };
 await run(0,[]);
}
