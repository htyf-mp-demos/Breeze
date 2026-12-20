import {mergeByUniqueKey} from './mergeByUniqueKey';

/** 源端 ComicFollow 的同步字段；保留未知字段以便后续版本往返。 */
export interface FollowRecord extends Record<string, unknown> {
  uniqueKey:string; source:string; comicId:string; title:string; description:string;
  cover:string; creator:string; titleMeta:string; metadata:string;
  lastChapterCount:number; detectedChapterCount:number; detectedChapterTitle:string;
  hasUpdate:boolean; updateTime:string; deleted:boolean; createdAt:string;
  updatedAt:string; schemaVersion:number;
}

/** 校验追更存储和同步载荷共用的记录结构。 */
export function parseFollowRecord(value:unknown):FollowRecord {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('追更记录无效');
  const raw=value as Record<string,unknown>;
  const strings=['uniqueKey','source','comicId','title','description','cover','creator','titleMeta','metadata','updateTime','createdAt','updatedAt'];
  if(strings.some(key=>typeof raw[key]!=='string')||typeof raw.hasUpdate!=='boolean'||typeof raw.deleted!=='boolean'||!Number.isInteger(raw.lastChapterCount)||!Number.isInteger(raw.detectedChapterCount)||!Number.isInteger(raw.schemaVersion))throw new Error('追更记录无效');
  if(!raw.source||!raw.comicId||raw.uniqueKey!==`${raw.source}:${raw.comicId}`||['updateTime','createdAt','updatedAt'].some(key=>!Number.isFinite(Date.parse(raw[key] as string))))throw new Error('追更记录身份或时间无效');
  if(raw.detectedChapterTitle!=null&&typeof raw.detectedChapterTitle!=='string')throw new Error('追更章节标题无效');
  const {id: _localId,...syncFields}=raw;
  return {...syncFields,detectedChapterTitle:raw.detectedChapterTitle??''} as FollowRecord;
}

/** 更新时间相同时保留本地，删除标记参与普通记录合并。 */
export function mergeFollowRecords(local:readonly unknown[],cloud:readonly unknown[]):FollowRecord[] {
  return mergeByUniqueKey(local.map(parseFollowRecord),cloud.map(parseFollowRecord));
}
