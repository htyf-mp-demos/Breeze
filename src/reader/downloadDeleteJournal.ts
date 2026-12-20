import type {BatchChange} from '../sync/recoverableBatch';

export type DownloadCleanupIdentity={source:string;comicId:string};
type Storage={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void;getAllKeys?:()=>string[]};
const prefix='reader:download-delete-cleanup:v1:';
const normalized=(item:DownloadCleanupIdentity):DownloadCleanupIdentity=>{const source=item.source.trim(),comicId=item.comicId;if(!source||!comicId.trim())throw new Error('下载清理身份无效');return {source,comicId};};
const keyOf=(item:DownloadCleanupIdentity)=>{const id=normalized(item);return prefix+JSON.stringify([id.source,id.comicId]);};
const recordKey=(item:DownloadCleanupIdentity)=>{const id=normalized(item);return 'reader-download:v1:'+JSON.stringify([id.source,id.comicId]);};
export function assertNoPendingDownloadCleanup(storage:Storage,item:DownloadCleanupIdentity):void {
 const id=normalized(item),raw=storage.getString(keyOf(id));if(!raw)return;
 if(raw!==JSON.stringify(id))throw new Error('下载清理记录损坏');
 throw new Error('该漫画仍有未完成的下载清理');
}

/** 与删除索引一同提交，确保文件清理中断后仍可发现。 */
export function downloadCleanupChange(storage:Storage,item:DownloadCleanupIdentity):BatchChange {
 const id=normalized(item),key=keyOf(id),expected=storage.getString(key)??null;
 if(expected)throw new Error('该漫画仍有未完成的下载清理');
 return {key,expected,value:JSON.stringify(id)};
}
export function pendingDownloadCleanups(storage:Storage):DownloadCleanupIdentity[] {
 if(!storage.getAllKeys)throw new Error('无法列举下载清理记录');
 const result:DownloadCleanupIdentity[]=[];
 for(const key of storage.getAllKeys()){if(!key.startsWith(prefix))continue;const raw=storage.getString(key);if(!raw)continue;
  let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('下载清理记录损坏');}
  if(!value||typeof value!=='object'||Array.isArray(value)||typeof (value as DownloadCleanupIdentity).source!=='string'||typeof (value as DownloadCleanupIdentity).comicId!=='string')throw new Error('下载清理记录损坏');
  const id=normalized(value as DownloadCleanupIdentity);if(keyOf(id)!==key||JSON.stringify(id)!==raw)throw new Error('下载清理记录损坏');result.push(id);
 }
 return result;
}
/** 必须由调用方持有同漫画文件锁；任何仍存在的原始索引均阻止清理。 */
export async function runPendingDownloadCleanup(storage:Storage,item:DownloadCleanupIdentity,remove:()=>Promise<void>):Promise<boolean>{
 const id=normalized(item),key=keyOf(id),raw=storage.getString(key);if(!raw)return false;
 if(raw!==JSON.stringify(id))throw new Error('下载清理记录损坏');
 if(storage.getString(recordKey(id)))throw new Error('下载记录仍存在，不能清理文件');
 await remove();
 if(storage.getString(key)!==raw||storage.getString(recordKey(id)))throw new Error('下载清理期间记录发生变化');
 storage.set(key,'');return true;
}
