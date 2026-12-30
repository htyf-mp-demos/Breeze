import {assertNoPendingDownloadCleanup} from './downloadDeleteJournal';
import {applyComicEdit,type ComicEdit} from './comicEdit';
import {readerActivity} from './readerActivity';
import type {HistoryStorage} from './readHistory';
import type {OnlineChapter} from './chapterAdapter';
import type {ReadPage, ReadSnapshot} from './readSnapshot';
import {CURRENT_IMAGE_REVISION,JM_SOURCE_ID,needsImageRefresh,type OfflineImageKind} from './imageRevision';
import {waitForDownload} from './downloadCancellation';
import {comicImportJournalKey} from './comicImportTransactionAdapter';

export interface OfflineChapter {chapter: OnlineChapter; snapshot: ReadSnapshot;imageRevision?:number;jmDecoded?:boolean;imageKind?:OfflineImageKind}

/** 旧记录缺少类型时，内置 JM 图源沿用解码后的下载路径。 */
export function offlineChapterIsJm(item:OfflineChapter,source:string):boolean {
  return item.imageKind==='jm'||(item.imageKind==null&&(item.jmDecoded===true||source.trim()===JM_SOURCE_ID));
}
/** 按章节恢复下载时的处理方式，避免不同版本图源的章节互相影响。 */
export function offlineChapterSnapshot(item:OfflineChapter,source:string):ReadSnapshot {
  const jm=offlineChapterIsJm(item,source);
  return {...item.snapshot,docs:item.snapshot.docs.map(page=>({...page,offlineJmDecoded:jm}))};
}
export interface OfflineComicMetadata {description:string;cover:Record<string,unknown>;creator:Record<string,unknown>;titleMeta:unknown[];metadata:unknown[]}
export interface OfflineComic {source:string;comicId:string;title:string;chapters:OfflineChapter[];updatedAt:string;downloadedAt?:string;comicMetadata?:OfflineComicMetadata}
const PREFIX='reader-download:v1:';

function object(value:unknown):Record<string,unknown>|null{return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;}
export function readOfflineComicMetadata(value:unknown):OfflineComicMetadata|undefined {
  const item=object(value);if(!item||typeof item.description!=='string'||!object(item.cover)||!object(item.creator)||!Array.isArray(item.titleMeta)||!Array.isArray(item.metadata))return undefined;
  return {description:item.description,cover:item.cover as Record<string,unknown>,creator:item.creator as Record<string,unknown>,titleMeta:item.titleMeta,metadata:item.metadata};
}
/** 逐章校验存储数据；允许旧记录缺少非必要字段，不让一条损坏记录遮住其他下载。 */
export function readOfflineChapter(value:unknown):OfflineChapter|null {
  const item=object(value),chapter=object(item?.chapter),snapshot=object(item?.snapshot);
  if(!item||!chapter||!snapshot||typeof chapter.id!=='string'||!chapter.id.trim()||typeof chapter.name!=='string'||typeof chapter.order!=='number'||!Number.isFinite(chapter.order)||typeof snapshot.epId!=='string'||!snapshot.epId.trim()||!Array.isArray(snapshot.docs)||(!snapshot.docs.length&&object(chapter.extern)?.breezeEmpty!==true))return null;
  const pages:ReadPage[]=[];
  for(const raw of snapshot.docs){const page=object(raw),extern=object(page?.extern)??{};if(!page||typeof page.path!=='string'||(!page.path.trim()&&extern.downloadSkipped!==true))return null;pages.push({id:typeof page.id==='string'?page.id:'',path:page.path,originalName:typeof page.originalName==='string'?page.originalName:'',fileServer:typeof page.fileServer==='string'?page.fileServer:'',storageChapterId:typeof page.storageChapterId==='string'?page.storageChapterId:'',extern});}
  return {chapter:{id:chapter.id,name:chapter.name,order:chapter.order,groupTitle:typeof chapter.groupTitle==='string'?chapter.groupTitle:'',requestId:typeof chapter.requestId==='string'?chapter.requestId:null,storageId:typeof chapter.storageId==='string'?chapter.storageId:null,extern:object(chapter.extern)??{}},snapshot:{epId:snapshot.epId,epName:typeof snapshot.epName==='string'?snapshot.epName:chapter.name,epPages:typeof snapshot.epPages==='string'?snapshot.epPages:String(pages.length),length:typeof snapshot.length==='number'&&Number.isFinite(snapshot.length)?snapshot.length:pages.length,docs:pages},...(typeof item.imageRevision==='number'&&Number.isFinite(item.imageRevision)?{imageRevision:item.imageRevision}:{}),...(typeof item.jmDecoded==='boolean'?{jmDecoded:item.jmDecoded}:{}),...(item.imageKind==='jm'||item.imageKind==='plain'?{imageKind:item.imageKind}:{})};
}

/** 存储 ID 和排序号可被不同章节共享，不能用于判定章节身份。 */
function sameChapterIdentity(a:OnlineChapter,b:OnlineChapter):boolean {
  const ids=[a.id,a.requestId].filter((value):value is string=>typeof value==='string'&&!!value.trim()).map(value=>value.trim());
  return [b.id,b.requestId].some(value=>typeof value==='string'&&!!value.trim()&&ids.includes(value.trim()));
}

/** 在线章节按逻辑 ID、请求 ID 查找已下载记录，不能将排序号当作身份。 */
export function findDownloadedChapter(record:OfflineComic|null,chapter:OnlineChapter,isJm?:boolean):number {
  if(!record)return -1;
  const index=record.chapters.findIndex(item=>sameChapterIdentity(item.chapter,chapter));
  if(index<0)return -1;
  const item=record.chapters[index];
  return item.chapter.extern?.breezeEmpty===true||needsImageRefresh(record.source,item.imageRevision,isJm,item.jmDecoded,item.imageKind)?-1:index;
}

/** 详情章节点击按逻辑 ID 查找；继续阅读未命中时再按请求 ID 查找。 */
export function findDownloadedChapterForReading(record:OfflineComic|null,chapter:OnlineChapter,isJm?:boolean,allowRequestFallback=false):number {
  const key=chapter.id.trim();if(!record||!key)return -1;
  const find=(value:string)=>record.chapters.findIndex(item=>item.chapter.id===value||(item.chapter.requestId?.trim()||item.chapter.id)===value||String(item.chapter.order)===value);
  let index=find(key);
  const requestId=chapter.requestId?.trim()||key;
  if(index<0&&allowRequestFallback&&requestId!==key)index=find(requestId);
  if(index<0)return -1;
  const item=record.chapters[index];
  return item.chapter.extern?.breezeEmpty===true||needsImageRefresh(record.source,item.imageRevision,isJm,item.jmDecoded,item.imageKind)?-1:index;
}

/** 详情行状态以已下载逻辑 ID 集合判断在线章节的 ID、请求 ID 或序号。 */
export function downloadedChapterIds(record:OfflineComic|null):Set<string> {
  return new Set(record?.chapters.filter(item=>item.chapter.extern?.breezeEmpty!==true).map(item=>item.chapter.id)??[]);
}
export function isChapterDownloadedInIds(ids:ReadonlySet<string>,chapter:OnlineChapter):boolean {
  return ids.has(chapter.id)||ids.has(chapter.requestId?.trim()||chapter.id)||ids.has(String(chapter.order));
}
export function isChapterDownloadedForStatus(record:OfflineComic|null,chapter:OnlineChapter):boolean {
  return isChapterDownloadedInIds(downloadedChapterIds(record),chapter);
}

/** 源删除入口使用在线逻辑 ID，匹配本地逻辑 ID、请求 ID 或排序号。 */
export function findDownloadedChapterForDeletion(record:OfflineComic|null,chapterId:string):number {
  const key=chapterId.trim();if(!record||!key)return -1;
  return record.chapters.findIndex(item=>item.chapter.id===key||(item.chapter.requestId?.trim()||item.chapter.id)===key||String(item.chapter.order)===key);
}

/** 仅在章节所有文件提交成功后记录章节，避免半成品显示为可离线阅读。 */
export class OfflineLibrary {
  private readonly storage:HistoryStorage;
  constructor(storage:HistoryStorage,private readonly commitDownload?:(record:OfflineComic,expected:string|null)=>void){this.storage=storage;}
  private key(source:string,comicId:string){return PREFIX+JSON.stringify([source.trim(),comicId]);}
  get(source:string,comicId:string):OfflineComic|null {
    try{const raw=this.storage.getString(this.key(source,comicId));if(!raw)return null;const item=object(JSON.parse(raw));if(!item||item.source!==source.trim()||item.comicId!==comicId||typeof item.title!=='string'||typeof item.updatedAt!=='string'||!Array.isArray(item.chapters))return null;const chapters=item.chapters.map(readOfflineChapter).filter((chapter):chapter is OfflineChapter=>chapter!==null),comicMetadata=readOfflineComicMetadata(item.comicMetadata),downloadedAt=typeof item.downloadedAt==='string'?item.downloadedAt:item.updatedAt;return chapters.length||(!item.chapters.length&&item.editedEmpty===true)?{source:source.trim(),comicId,title:item.title,updatedAt:item.updatedAt,downloadedAt,chapters,...(comicMetadata?{comicMetadata}:{})}:null;}catch{return null;}
  }
  list():OfflineComic[] {
    if(!this.storage.getAllKeys)throw new Error('存储不支持列举下载');
    const result:OfflineComic[]=[];
    for(const key of this.storage.getAllKeys()){if(!key.startsWith(PREFIX))continue;try{const id:unknown=JSON.parse(key.slice(PREFIX.length));if(!Array.isArray(id)||id.length!==2||typeof id[0]!=='string'||typeof id[1]!=='string')continue;const item=this.get(id[0],id[1]);if(item)result.push(item);}catch{/* 忽略损坏记录。 */}}
    return result.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  }
  /** 重新选择已下载章节时补齐详情，不改变章节或下载排序。 */
  /** Preserve unknown fields and reject stale edits, including reordered pages. */
  edit(expected:OfflineComic,change:ComicEdit,now=new Date()):OfflineComic {
    const {source,comicId}=expected,key=this.key(source,comicId);
    if(this.storage.getString(comicImportJournalKey({source,comicId})))throw Error('Import in progress');
    assertNoPendingDownloadCleanup(this.storage,{source,comicId});
    const raw=this.storage.getString(key),current=this.get(source,comicId);
    if(!raw||!current||JSON.stringify(current)!==JSON.stringify(expected))throw Error('Download changed');
    const record=JSON.parse(raw) as OfflineComic;
    if(record.chapters.length!==current.chapters.length)throw Error('Damaged download');
    const updated=applyComicEdit(record,change) as OfflineComic & {editedEmpty?:boolean};
    if(!updated.chapters.every(c=>readOfflineChapter(c))||new Set(updated.chapters.map(c=>c.chapter.id)).size!==updated.chapters.length)throw Error('Invalid chapters');
    if(updated.chapters.length===0)updated.editedEmpty=true;else delete updated.editedEmpty;
    updated.downloadedAt=current.downloadedAt;
    updated.updatedAt=now.toISOString();
    this.storage.set(key,JSON.stringify(updated));
    return this.get(source,comicId)!;
  }
  updateMetadata(source:string,comicId:string,value:unknown):void {
    if(this.storage.getString(comicImportJournalKey({source:source.trim(),comicId})))return;
    const comicMetadata=readOfflineComicMetadata(value),raw=this.storage.getString(this.key(source,comicId));
    if(!comicMetadata||!raw)return;
    let record:Record<string,unknown>|null;try{record=object(JSON.parse(raw));}catch{return;}
    if(!record||record.source!==source.trim()||record.comicId!==comicId||!Array.isArray(record.chapters))return;
    this.storage.set(this.key(source,comicId),JSON.stringify({...record,comicMetadata}));
  }
  /** 删除索引记录，空漫画不会再显示在下载列表。 */
  removeChapter(source:string,comicId:string,chapterId:string,now=new Date()):{removed:OfflineChapter;remaining:OfflineComic|null}|null {
    const record=this.get(source,comicId);if(!record)return null;
    const index=record.chapters.findIndex(item=>item.chapter.id===chapterId);if(index<0)return null;
    const chapters=[...record.chapters],removed=chapters.splice(index,1)[0];
    const next={...record,chapters,updatedAt:now.toISOString()};
    this.storage.set(this.key(source,comicId),JSON.stringify(next));
    return {removed,remaining:chapters.length?next:null};
  }
  saveChapter(input:{source:string;comicId:string;title:string;chapter:OnlineChapter;snapshot:ReadSnapshot;jmDecoded?:boolean;comicMetadata?:OfflineComicMetadata},now=new Date()):OfflineComic {
    if(!input.source.trim()||!input.comicId.trim()||!input.chapter.id.trim()||!input.snapshot.docs.length)throw new Error('下载章节数据无效');
    const expected=this.storage.getString(this.key(input.source,input.comicId))??null,existing=this.get(input.source,input.comicId);
    const chapters=[...(existing?.chapters ?? [])];
    const chapter=input.chapter.name.trim()?input.chapter:{...input.chapter,name:input.snapshot.epName};
    const saved={chapter,snapshot:input.snapshot,imageRevision:CURRENT_IMAGE_REVISION,...(input.jmDecoded!==undefined?{imageKind:input.jmDecoded?'jm' as const:'plain' as const,...(input.jmDecoded?{jmDecoded:true}:{})}:{})};
    const index=chapters.findIndex(item=>sameChapterIdentity(item.chapter,chapter));
    if(index<0)chapters.push(saved);else chapters[index]=saved;
    if(chapters.every(item=>item.chapter.order>0))chapters.sort((a,b)=>a.chapter.order-b.chapter.order);
    const comicMetadata=readOfflineComicMetadata(input.comicMetadata)??existing?.comicMetadata;
    const record={source:input.source.trim(),comicId:input.comicId,title:input.title,chapters,updatedAt:now.toISOString(),downloadedAt:now.toISOString(),...(comicMetadata?{comicMetadata}:{})};
    if(this.commitDownload)this.commitDownload(record,expected);else this.storage.set(this.key(record.source,record.comicId),JSON.stringify(record));return record;
  }
}

/** 有界并发处理图片；所有在途写入结束后才提交章节或返回错误。 */
export async function downloadOfflineChapter(options:{library:OfflineLibrary;source:string;comicId:string;title:string;comicMetadata?:OfflineComicMetadata;chapter:OnlineChapter;snapshot:ReadSnapshot;jmDecoded?:boolean;savePage:(page:ReadPage)=>Promise<void|'skipped'>;signal?:AbortSignal;concurrency?:number;onProgress?:(done:number,total:number)=>void}):Promise<OfflineComic> {
  if(!options.snapshot.docs.length)throw new Error('章节没有图片');
  if(options.signal?.aborted)throw new Error('下载已取消');
  // 已取得章节页数时立即发布，慢图源无需等首张完成才看到总数。
  options.onProgress?.(0,options.snapshot.docs.length);
  // 图片路径不一定唯一：不同页可能使用同名路径或不同存储章节。
  const skippedPages=new Set<number>();
  const requested=options.concurrency??1,concurrency=Number.isFinite(requested)?Math.max(1,Math.min(32,Math.trunc(requested))):1;
  let activeWorkers=0,next=0,completed=0,failed=false,firstError:unknown;
  const worker=async()=>{
    while(!failed){
      if(next>=options.snapshot.docs.length||options.signal?.aborted)return;
      if(activeWorkers>=readerActivity.limit(concurrency)){
        await readerActivity.waitForExit(options.signal);
        continue;
      }
      const pause=readerActivity.yieldIfScrolling(options.signal);
      if(pause){
        await pause;
        if(failed||options.signal?.aborted||next>=options.snapshot.docs.length)return;
        if(activeWorkers>=readerActivity.limit(concurrency))continue;
      }
      const index=next++;
      activeWorkers++;
      try{
        if(options.signal?.aborted)throw new Error('下载已取消');
        const page=options.snapshot.docs[index],result=page.path.trim()?await options.savePage(page):'skipped';
        if(result==='skipped')skippedPages.add(index);
        if(options.signal?.aborted)throw new Error('下载已取消');
        completed++;options.onProgress?.(completed,options.snapshot.docs.length);
      }catch(error){if(!failed){failed=true;firstError=error;}return;}finally{activeWorkers--;}
    }
  };
  await Promise.all(Array.from({length:Math.min(concurrency,options.snapshot.docs.length)},()=>worker()));
  if(failed)throw firstError;
  if(options.signal?.aborted)throw new Error('下载已取消');
  // 源端保存章节时会规范化每个图片路径；空路径不能落库为已下载章节。
  if(options.snapshot.docs.some(page=>!page.path.trim()))throw new Error('normalizeStoredAssetPath requires non-empty path');
  const snapshot={...options.snapshot,docs:options.snapshot.docs.map((page,index)=>skippedPages.has(index)?{...page,extern:{...page.extern,downloadSkipped:true}}:page)};
  return options.library.saveChapter({...options,snapshot});
}

/** 逐页确认下载文件；损坏的章节记录不能被视为完整。 */
export async function offlineChapterFilesAvailable(item:OfflineChapter,hasPage:(page:ReadPage)=>Promise<boolean>,signal?:AbortSignal):Promise<boolean>{
  if(!item.snapshot||typeof item.snapshot.epId!=='string'||!Array.isArray(item.snapshot.docs)||!item.snapshot.docs.length)return false;
  for(const page of item.snapshot.docs){if(signal?.aborted)throw new Error('下载已取消');if(!page||typeof page.path!=='string')return false;if(page.extern?.downloadSkipped===true)continue;if(!page.path.trim()||!await waitForDownload(hasPage(page),signal))return false;}
  if(signal?.aborted)throw new Error('下载已取消');return true;
}

/** 顺序补齐尚未下载的章节；每章独立提交，失败或取消后可再次调用继续。 */
export async function downloadMissingChapters(options:{library:OfflineLibrary;source:string;comicId:string;chapters:OnlineChapter[];isJm?:boolean;download:(chapter:OnlineChapter,index:number)=>Promise<void>;isAvailable?:(chapter:OfflineChapter)=>Promise<boolean>;signal?:AbortSignal;onProgress?:(completed:number,total:number,chapter:OnlineChapter)=>void}):Promise<number> {
  const completed:OnlineChapter[]=[];
  for(const item of options.library.get(options.source,options.comicId)?.chapters ?? []){
    if(options.signal?.aborted)throw new Error('下载已取消');
    if(needsImageRefresh(options.source,item.imageRevision,options.isJm,item.jmDecoded,item.imageKind))continue;
    if(!options.isAvailable||await waitForDownload(options.isAvailable(item),options.signal))completed.push(item.chapter);
  }
  if(options.signal?.aborted)throw new Error('下载已取消');
  const pending=options.chapters.map((chapter,index)=>({chapter,index})).filter(item=>!completed.some(saved=>sameChapterIdentity(saved,item.chapter)));
  let count=0;
  for(const item of pending){
    if(options.signal?.aborted)throw new Error('下载已取消');
    await options.download(item.chapter,item.index);
    if(options.signal?.aborted)throw new Error('下载已取消');
    count++;
    options.onProgress?.(count,pending.length,item.chapter);
    if(options.signal?.aborted)throw new Error('下载已取消');
  }
  return count;
}

/** 先删除索引，再清理不被其他下载章节引用的规范文件；清理失败只留下孤儿文件。 */
export async function removeOfflineChapter(options:{library:OfflineLibrary;source:string;comicId:string;chapterId:string;pathFor:(page:ReadPage,snapshot:ReadSnapshot,item:OfflineChapter)=>string;coverPath?:(record:OfflineComic)=>string|undefined;removeWhole?:(record:OfflineComic)=>Promise<void>;removeWholeIndex?:()=>void;removeFile:(path:string)=>Promise<unknown>}):Promise<OfflineComic|null> {
  const record=options.library.get(options.source,options.comicId);
  const target=record?.chapters.find(item=>item.chapter.id===options.chapterId);
  if(!record||!target)return record;
  if(record.chapters.length===1&&options.removeWhole){
    if(options.removeWholeIndex){options.removeWholeIndex();await options.removeWhole(record);return null;}
    const result=options.library.removeChapter(options.source,options.comicId,options.chapterId);
    if(!result)return options.library.get(options.source,options.comicId);
    await options.removeWhole(record);
    return result.remaining;
  }
  const paths=(item:OfflineChapter)=>item.snapshot.docs.filter(page=>page.extern.downloadSkipped!==true).map(page=>options.pathFor(page,item.snapshot,item));
  const retained=new Set(record.chapters.filter(item=>item!==target).flatMap(paths));
  const cover=options.coverPath?.(record),last=record.chapters.length===1;
  if(cover&&!last)retained.add(cover);
  const remove=[...new Set([...paths(target),...(cover&&last?[cover]:[])])].filter(path=>!retained.has(path));
  const result=options.library.removeChapter(options.source,options.comicId,options.chapterId);
  if(!result)return options.library.get(options.source,options.comicId);
  const failures:string[]=[];
  for(const path of remove){try{await options.removeFile(path);}catch{failures.push(path);}}
  if(failures.length)throw new Error(`章节记录已删除，但 ${failures.length} 个下载文件清理失败`);
  return result.remaining;
}

/** 取消时只清理本次新建且不被任何已保存章节引用的文件。 */
export async function cleanupCanceledChapterFiles(options:{created:ReadonlySet<string>;record:OfflineComic|null;pathFor:(page:ReadPage,snapshot:ReadSnapshot,item:OfflineChapter)=>string;removeFile:(path:string)=>Promise<unknown>}):Promise<string[]> {
  const retained=new Set<string>();
  for(const item of options.record?.chapters??[])for(const page of item.snapshot.docs){if(page.extern.downloadSkipped!==true)retained.add(options.pathFor(page,item.snapshot,item));}
  const failed:string[]=[];
  for(const path of options.created){if(retained.has(path))continue;try{await options.removeFile(path);}catch{failed.push(path);}}
  return failed;
}
