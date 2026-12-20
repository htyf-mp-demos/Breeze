import {findDownloadedChapterForDeletion,isChapterDownloadedForStatus,type OfflineComic} from './offlineLibrary';
import type {OnlineChapter} from './chapterAdapter';

/** 图源未声明时沿用源应用默认允许下载的行为。 */
export function downloadPermission(normal:Record<string,unknown>):{allowed:boolean;reason:string} {
  if(normal.allowDownload!==false)return {allowed:true,reason:''};
  const reason=typeof normal.allowDownloadReason==='string'?normal.allowDownloadReason.trim():'';
  return {allowed:false,reason:reason||'该图源不允许下载'};
}

/** 保持图源章节原有顺序，只提交选中的章节。 */
export function selectedDownloadChapters<T extends {id:string}>(chapters:readonly T[],selected:ReadonlySet<string>):T[] {
  return chapters.filter(chapter=>selected.has(chapter.id));
}

/** 章节映射可能指向同一条旧记录，删除时只处理一次原始记录 ID。 */
export function selectedDownloadedIds(record:OfflineComic|null,chapters:readonly OnlineChapter[],_isJm?:boolean):string[] {
  if(!record)return [];
  const ids=new Set<string>();
  for(const chapter of chapters){if(!isChapterDownloadedForStatus(record,chapter))continue;const index=findDownloadedChapterForDeletion(record,chapter.id);if(index>=0)ids.add(record.chapters[index].chapter.id);}
  return [...ids];
}
