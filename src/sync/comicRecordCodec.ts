import type {ReadHistory} from '../reader/readHistory';
import type {FavoriteComic} from '../reader/favoriteStore';

type JsonObject = Record<string, unknown>;
export interface ComicSyncRecord {
  uniqueKey:string; source:string; comicId:string; title:string; description:string;
  cover:string; creator:string; titleMeta:string; metadata:string;
  createdAt:string; updatedAt:string; deleted:boolean; schemaVersion:number;
}
export interface HistorySyncRecord extends ComicSyncRecord {
  chapterId:string; chapterTitle:string; chapterOrder:number; pageIndex:number; lastReadAt:string;
}

function identity(source:string,comicId:string):string {
  if(!source || source.trim()!==source || !comicId)throw new Error('同步漫画身份无效');
  return `${source}:${comicId}`;
}
function json(value:unknown,kind:'object'|'array'):string {
  if(!value || typeof value!=='object' || Array.isArray(value)!==(kind==='array'))throw new Error('同步漫画元数据缺失');
  const encoded=JSON.stringify(value);if(!encoded)throw new Error('同步漫画元数据无效');return encoded;
}
function parseJson(value:string,kind:'object'|'array'):JsonObject|unknown[] {
  let parsed:unknown;try{parsed=JSON.parse(value);}catch{throw new Error('同步漫画元数据无效');}
  json(parsed,kind);return parsed as JsonObject|unknown[];
}
function validDate(value:unknown):value is string {return typeof value==='string'&&value.length>0&&Number.isFinite(Date.parse(value));}
function validateCommon(item:ComicSyncRecord):void {
  if(item.uniqueKey!==identity(item.source,item.comicId)||typeof item.title!=='string'||typeof item.description!=='string'||typeof item.deleted!=='boolean'||item.schemaVersion!==2||!validDate(item.createdAt)||!validDate(item.updatedAt))throw new Error('同步漫画记录无效');
}

/** 仅转换字段齐全的历史，旧记录缺失元数据时拒绝导出，避免覆盖远端详情。 */
export function historyToSync(item:ReadHistory):HistorySyncRecord {
  const out:HistorySyncRecord={uniqueKey:identity(item.source,item.comicId),source:item.source,comicId:item.comicId,title:item.title,description:item.description as string,cover:json(item.cover,'object'),creator:json(item.creator,'object'),titleMeta:json(item.titleMeta,'array'),metadata:json(item.metadata,'array'),createdAt:item.createdAt,updatedAt:item.updatedAt as string,deleted:item.deleted as boolean,schemaVersion:2,chapterId:item.chapterId,chapterTitle:item.chapterTitle,chapterOrder:item.chapterOrder,pageIndex:item.pageIndex,lastReadAt:item.lastReadAt};
  validateHistory(out);return out;
}
function validateHistory(item:HistorySyncRecord):void {
  validateCommon(item);
  if(typeof item.chapterId!=='string'||typeof item.chapterTitle!=='string'||!Number.isInteger(item.chapterOrder)||!Number.isInteger(item.pageIndex)||!validDate(item.lastReadAt))throw new Error('同步阅读历史无效');
}
export function historyFromSync(item:HistorySyncRecord):ReadHistory {
  validateHistory(item);
  return {source:item.source,comicId:item.comicId,title:item.title,description:item.description,cover:parseJson(item.cover,'object') as JsonObject,creator:parseJson(item.creator,'object') as JsonObject,titleMeta:parseJson(item.titleMeta,'array') as unknown[],metadata:parseJson(item.metadata,'array') as unknown[],createdAt:item.createdAt,updatedAt:item.updatedAt,deleted:item.deleted,chapterId:item.chapterId,chapterTitle:item.chapterTitle,chapterOrder:item.chapterOrder,pageIndex:item.pageIndex,lastReadAt:item.lastReadAt};
}
export function favoriteToSync(item:FavoriteComic):ComicSyncRecord {
  const out:ComicSyncRecord={uniqueKey:identity(item.source,item.comicId),source:item.source,comicId:item.comicId,title:item.title,description:item.description,cover:json(item.cover,'object'),creator:json(item.creator,'object'),titleMeta:json(item.titleMeta,'array'),metadata:json(item.metadata,'array'),createdAt:item.createdAt,updatedAt:item.updatedAt,deleted:item.deleted,schemaVersion:2};
  validateCommon(out);return out;
}
export function favoriteFromSync(item:ComicSyncRecord):FavoriteComic {
  validateCommon(item);
  return {source:item.source,comicId:item.comicId,title:item.title,description:item.description,cover:parseJson(item.cover,'object') as JsonObject,creator:parseJson(item.creator,'object') as JsonObject,titleMeta:parseJson(item.titleMeta,'array') as unknown[],metadata:parseJson(item.metadata,'array') as unknown[],createdAt:item.createdAt,updatedAt:item.updatedAt,deleted:item.deleted};
}
