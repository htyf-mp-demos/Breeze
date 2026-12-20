import {findChapterDownloadTask, type DownloadQueue} from './downloadQueue';
import type {OfflineComic} from './offlineLibrary';

/** 与源端一致：有本章任务时拒绝删除；删除最后一章前取消并等待同漫画任务。 */
export async function deleteDownloadedChapter(options:{queue:DownloadQueue;source:string;comicId:string;chapterId:string;getRecord:()=>OfflineComic|null;remove:()=>Promise<OfflineComic|null>;onWholeRemoved?:()=>void}):Promise<OfflineComic|null>{
  return options.queue.withComicDeletion(options.source,options.comicId,async cancelRemaining=>{
    const record=options.getRecord(),chapter=record?.chapters.find(item=>item.chapter.id===options.chapterId);
    if(!record||!chapter)return record;
    if(findChapterDownloadTask(options.queue.list(),options.source,options.comicId,chapter.chapter))throw new Error('章节还有未完成的下载任务，请先取消');
    if(record.chapters.length===1)await cancelRemaining();
    try{return await options.remove();}finally{if(record.chapters.length===1&&!options.getRecord())options.onWholeRemoved?.();}
  });
}
