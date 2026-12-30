import jssdk from '@htyf-mp/js-sdk';
import {breezeStorage} from '../storage/storage';
import {htyfAssetFiles} from '../storage/htyfAssetFiles';
import {writeTrackedHtyfAsset} from './htyfAssetStore';
import {cleanupCanceledChapterFiles, downloadOfflineChapter, offlineChapterFilesAvailable, offlineChapterIsJm, removeOfflineChapter, OfflineLibrary, type OfflineChapter} from './offlineLibrary';
import type {ReadImageService} from './readImageService';
import type {ReadSnapshot} from './readSnapshot';
import {htyfComicDownloadDirectories,htyfDownloadAssetCandidates} from './htyfAssetPaths';
import {pageImageRequest} from './pageImageRequest';
import {waitForDownload} from './downloadCancellation';
import {retryDownloadImage} from './downloadImageRetry';
import {ImageEmptyError,ImageNotFoundError} from './imageLoader';
import type {OnlineChapter} from './chapterAdapter';
import {DownloadJournal,type DownloadIdentity} from './downloadJournal';
import {readDownloadImage,recoverDownloadWithoutCache} from './readDownloadImage';
import {FolderShelfStore} from './folderShelfStore';
import {pendingDownloadCleanups,runPendingDownloadCleanup} from './downloadDeleteJournal';
import {createHtyfFolderShelfStore} from './htyfFolderShelfStore';
import {pendingComicImports} from './comicImportTransactionAdapter';
import {createHtyfComicImportTransaction} from './htyfComicImportTransaction';
import {recoverComicImport} from './comicImportTransaction';

export const offlineLibrary=new OfflineLibrary(breezeStorage,(record,expected)=>createHtyfFolderShelfStore().saveDownloadedRecord(record,expected));
export const downloadJournal=new DownloadJournal(breezeStorage);

// 规范下载路径以图源和漫画为前缀；同一本漫画可能共享文件，必须串行。
import {swapKey} from '../storage/downloadSwap';
export const offlineIdle=()=>offlineQueues.size===0;
const offlineQueues=new Map<string,Promise<void>>();
export function serialOffline<T>(source:string,comicId:string,task:()=>Promise<T>):Promise<T>{
  if(breezeStorage.getString(swapKey))return Promise.reject(Error('正在恢复下载文件'));
  const key=JSON.stringify([source.trim(),comicId.trim()]);
  const previous=offlineQueues.get(key)??Promise.resolve(),result=previous.then(task);
  const tail=result.then(()=>undefined,()=>undefined);offlineQueues.set(key,tail);
  void tail.then(()=>{if(offlineQueues.get(key)===tail)offlineQueues.delete(key);});
  return result;
}

async function recoverImportLocked(source:string,comicId:string,downloadRoot:string):Promise<void>{
 const {io}=createHtyfComicImportTransaction({source:source.trim(),comicId},downloadRoot);await recoverComicImport(io);
}
/** 在下载队列启动前恢复；各漫画独立加锁，失败会保留检查点。 */
export async function recoverHtyfComicImports(downloadRoot:string):Promise<number>{
 let failed=0;for(const item of pendingComicImports(breezeStorage))try{await serialOffline(item.source,item.comicId,()=>recoverImportLocked(item.source,item.comicId,downloadRoot));}catch{failed++;}return failed;
}

async function cleanupComicFilesLocked(options:{source:string;comicId:string;downloadRoot:string}):Promise<void>{
 await runPendingDownloadCleanup(breezeStorage,options,async()=>{
  const failed:string[]=[];
  for(const directory of htyfComicDownloadDirectories({root:options.downloadRoot,from:options.source,comicId:options.comicId}))try{await htyfAssetFiles.remove(directory);}catch{failed.push(directory);}
  if(failed.length)throw new Error(`${failed.length} 个下载目录清理失败`);
 });
}
/** 调用方先锁定并取消同漫画下载，再移除记录；此处只清理规范目录。 */
export function removeHtyfComicDownloadFiles(options:{source:string;comicId:string;downloadRoot:string}):Promise<void>{
 return serialOffline(options.source,options.comicId,async()=>{await recoverImportLocked(options.source,options.comicId,options.downloadRoot);await cleanupComicFilesLocked(options);});
}
/** 启动时重试中断的删除；单本清理失败不会阻止其他漫画恢复。 */
export async function recoverHtyfComicDownloadCleanups(downloadRoot:string):Promise<number>{
 const pending=pendingDownloadCleanups(breezeStorage);let failed=0;
 for(const item of pending)try{await removeHtyfComicDownloadFiles({...item,downloadRoot});}catch{failed++;}
 return failed;
}

/** 与离线读取相同的下载候选检查，缓存文件不能证明章节已离线保存。 */
export async function isHtyfOfflineChapterAvailable(source:string,comicId:string,item:OfflineChapter,downloadRoot:string,signal?:AbortSignal):Promise<boolean>{
  const jmDecoded=offlineChapterIsJm(item,source);
  try{return await offlineChapterFilesAvailable(item,async page=>{
    const candidates=htyfDownloadAssetCandidates({from:source,comicId,chapterId:item.snapshot.epId,storageChapterId:page.storageChapterId,path:page.path,isCover:false,jmDecoded,root:downloadRoot});
    return !!await htyfAssetFiles.findDownload(candidates);
  },signal);}catch(error){if(signal?.aborted)throw error;return false;}
}

/** 先复用图片管线完成下载和解码，再写入独立下载目录。 */
export function downloadHtyfChapter(options:{source:string;comicId:string;title:string;comicMetadata?:import('./offlineLibrary').OfflineComicMetadata;chapter:OnlineChapter;snapshot:ReadSnapshot;downloadChapterId?:string;images:ReadImageService;downloadRoot:string;signal?:AbortSignal;concurrency?:number;shouldRetryUntilSuccess?:()=>boolean;onProgress?:(done:number,total:number)=>void}) {
  const work=serialOffline(options.source,options.comicId,async()=>{
    await recoverImportLocked(options.source,options.comicId,options.downloadRoot);
    if(options.signal?.aborted)throw new Error('下载已取消');
    const jmDecoded=await waitForDownload(options.images.isJm(),options.signal);
    const created=new Set<string>(),id={source:options.source,comicId:options.comicId,chapterId:options.chapter.id};
    try{const saved=await downloadOfflineChapter({...options,jmDecoded,library:offlineLibrary,savePage:async page=>{
      const chapterId=options.downloadChapterId??options.snapshot.epId;
      if(!page.fileServer.trim())return 'skipped';
      try{return await retryDownloadImage(async()=>{
        const request=pageImageRequest(page,options.comicId,chapterId);
        const identity={from:options.source,path:page.path,comicId:options.comicId,chapterId,storageChapterId:page.storageChapterId,isCover:false,jmDecoded};
        const legacyCandidates=htyfDownloadAssetCandidates({...identity,root:options.downloadRoot}).filter(item=>item.location==='legacyDownload');
        const legacyPaths=new Set(legacyCandidates.map(item=>item.path));
        const cachePath=htyfDownloadAssetCandidates({...identity,root:`${jssdk.getCachesDir()}/breeze/images`})[0]?.path;
        const read=(path:string)=>waitForDownload(htyfAssetFiles.read({path,location:'canonicalCache'}),options.signal);
        const commit=async(bytes:Uint8Array)=>{
          // 写入不可中断；串行队列持锁直到写入结束，避免与删除交错。
          let added=false;
          const result=await writeTrackedHtyfAsset({from:options.source,path:page.path,comicId:options.comicId,chapterId,storageChapterId:page.storageChapterId,isCover:false,jmDecoded},options.downloadRoot,bytes,'',{beforeCreate:path=>{added=downloadJournal.add(id,path);},undoCreate:path=>{if(added)downloadJournal.remove(id,path);}});
          if(result.created)created.add(result.path);
        };
        const image=await readDownloadImage({load:skipLegacy=>options.images.get({...request,forDownload:true,skipLegacy,signal:options.signal}),read,removeCache:path=>options.images.removeCorruptCache(request,path),isLegacy:path=>legacyPaths.has(path),isCache:path=>path===cachePath,signal:options.signal,commit,fallback:()=>recoverDownloadWithoutCache({legacy:async()=>(await htyfAssetFiles.findDownload(legacyCandidates))?.path??null,read,fetch:()=>options.images.fetchDownloadBytes({...request,jmDecoded,signal:options.signal}),commit,signal:options.signal})});
        if(!image)return 'skipped' as const;
      },options.signal,{shouldRetryUntilSuccess:options.shouldRetryUntilSuccess,interruptInFlight:false});}
      catch(error){const status=error&&typeof error==='object'&&'statusCode' in error?(error as {statusCode?:unknown}).statusCode:undefined;if(error instanceof ImageNotFoundError||error instanceof ImageEmptyError||status===404||status===422)return 'skipped';throw error;}
    }});downloadJournal.clear(id);return saved;}catch(error){
      if(options.signal?.aborted&&created.size){
        await cleanupCanceledChapterFiles({created,record:offlineLibrary.get(options.source,options.comicId),pathFor:(page,snapshot,item)=>{
          const path=htyfDownloadAssetCandidates({from:options.source,comicId:options.comicId,chapterId:snapshot.epId,storageChapterId:page.storageChapterId,path:page.path,isCover:false,jmDecoded:offlineChapterIsJm(item,options.source),root:options.downloadRoot})[0]?.path;
          if(!path)throw new Error('下载图片路径为空');return path;
        },removeFile:path=>htyfAssetFiles.remove(path)});
      }
      throw error;
    }
  });
  // 清理持有离线串行锁；队列必须等其真正结束才能启动下一章。
  return work;
}

/** 取消任务时恢复检查点；只接受当前下载根目录下的规范哈希路径。 */
export function cleanupHtyfDownloadJournal(id:DownloadIdentity,downloadRoot:string){
  // 无检查点时不需要文件锁，不受其他章节的慢下载影响。
  if(!downloadJournal.list(id).length)return Promise.resolve();
  return serialOffline(id.source,id.comicId,async()=>{
    await recoverImportLocked(id.source,id.comicId,downloadRoot);
    const root=downloadRoot.replace(/\/+$/,''),paths=downloadJournal.list(id);
    const prefixes=[false,true].map(jmDecoded=>htyfDownloadAssetCandidates({from:id.source,comicId:id.comicId,chapterId:id.chapterId,path:'journal-probe',isCover:false,jmDecoded,root})[0].path.split('/').slice(0,-2).join('/')+'/');
    const safe=paths.every(path=>prefixes.some(prefix=>path.startsWith(prefix)&&/^f_\d+\/f_\d+$/.test(path.slice(prefix.length))));
    if(!safe)throw new Error('下载文件检查点路径无效');
    const failed=await cleanupCanceledChapterFiles({created:new Set(paths),record:offlineLibrary.get(id.source,id.comicId),pathFor:(page,snapshot,item)=>{
      const path=htyfDownloadAssetCandidates({from:id.source,comicId:id.comicId,chapterId:snapshot.epId,storageChapterId:page.storageChapterId,path:page.path,isCover:false,jmDecoded:offlineChapterIsJm(item,id.source),root})[0]?.path;
      if(!path)throw new Error('下载图片路径为空');return path;
    },removeFile:path=>htyfAssetFiles.remove(path)});
    if(failed.length){for(const path of paths)if(!failed.includes(path))downloadJournal.remove(id,path);throw new Error(`${failed.length} 个下载文件清理失败`);}
    downloadJournal.clear(id);
  });
}

/** 只删除本迁移实现写入的规范路径，保留其他章节共享的文件。 */
export function deleteHtyfOfflineChapter(options:{source:string;comicId:string;chapterId:string;downloadRoot:string}) {
  return serialOffline(options.source,options.comicId,async()=>{await recoverImportLocked(options.source,options.comicId,options.downloadRoot);return removeOfflineChapter({...options,library:offlineLibrary,pathFor:(page,snapshot,item)=>{
    const chapterId=page.storageChapterId.trim()||snapshot.epId;
    const candidate=htyfDownloadAssetCandidates({from:options.source,comicId:options.comicId,chapterId,path:page.path,isCover:false,jmDecoded:offlineChapterIsJm(item,options.source),root:options.downloadRoot})[0];
    if(!candidate)throw new Error('下载图片路径为空');return candidate.path;
  },coverPath:record=>{
    const cover=record.comicMetadata?.cover,extern=cover?.extern;
    const extra=extern&&typeof extern==='object'&&!Array.isArray(extern)?extern as Record<string,unknown>:{};
    const own=String(cover?.path??''),path=own.trim()?own:String(extra.path??'');
    return path.trim()?htyfDownloadAssetCandidates({from:options.source,comicId:options.comicId,chapterId:'',path,isCover:true,root:options.downloadRoot})[0]?.path:undefined;
  },removeWholeIndex:()=>new FolderShelfStore(breezeStorage,'local',()=>{throw new Error('不应创建文件夹');}).removeLastDownloadRecord(options.source,options.comicId,options.chapterId),removeWhole:async()=>{try{await cleanupComicFilesLocked(options);}catch(error){throw new Error(`下载记录已删除，但文件清理失败：${error instanceof Error?error.message:String(error)}`);}},removeFile:path=>htyfAssetFiles.remove(path)});});
}
