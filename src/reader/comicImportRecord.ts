import {readOfflineChapter,readOfflineComicMetadata,type OfflineComic} from './offlineLibrary';

/** 恢复检查点时验证完整记录，避免损坏数据写入离线书架。 */
export function parseComicImportRecord(raw:string,identity:{source:string;comicId:string}):OfflineComic {
 let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('导入记录损坏');}
 if(!value||typeof value!=='object'||Array.isArray(value)||JSON.stringify(value)!==raw)throw new Error('导入记录损坏');
 const item=value as Record<string,unknown>;
 if(item.source!==identity.source||item.comicId!==identity.comicId||typeof item.title!=='string'||typeof item.updatedAt!=='string'||!Number.isFinite(Date.parse(item.updatedAt))||typeof item.downloadedAt!=='string'||!Number.isFinite(Date.parse(item.downloadedAt))||!Array.isArray(item.chapters)||!item.chapters.length||item.chapters.some(chapter=>!readOfflineChapter(chapter))||!readOfflineComicMetadata(item.comicMetadata))throw new Error('导入记录内容无效');
 return value as OfflineComic;
}
