import type {ReadHistory} from '../reader/readHistory';
import type {FavoriteComic} from '../reader/favoriteStore';
import {favoriteFromSync,favoriteToSync,historyFromSync,historyToSync,type ComicSyncRecord,type HistorySyncRecord} from './comicRecordCodec';
import {mergeByUniqueKey} from './mergeByUniqueKey';
import type {BatchChange,BatchStorage} from './recoverableBatch';
import {readOfflineComicMetadata} from '../reader/offlineLibrary';

const historyPrefix='reader-history:v1:',favoritePrefix='reader-favorite:v1:';
type Item={uniqueKey:string;updatedAt:string;key:string;raw:string};
export interface LocalComicSnapshot {histories:Item[];favorites:Item[];raw:Map<string,string>;dependencies:Map<string,string>}
const keyFor=(prefix:string,source:string,comicId:string)=>prefix+JSON.stringify([source,comicId]);
const metadataFields=['description','cover','creator','titleMeta','metadata'] as const;

/** 仅从同一漫画的完整收藏或下载记录补充缺失字段，不覆盖已有字段。 */
function restoreLegacyHistory(value:ReadHistory,storage:BatchStorage,dependencies:Map<string,string>):ReadHistory {
  const item={...value};
  if(item.updatedAt===undefined)item.updatedAt=item.lastReadAt;
  if(item.deleted===undefined)item.deleted=false;
  if(!metadataFields.some(field=>item[field]===undefined))return item;
  if(typeof item.source!=='string'||typeof item.comicId!=='string')return item;
  const suffix=JSON.stringify([item.source,item.comicId]);
  for(const prefix of [favoritePrefix,'reader-download:v1:']){
    const key=prefix+suffix,raw=storage.getString(key);if(!raw)continue;
    let parsed:unknown;try{parsed=JSON.parse(raw);}catch{continue;}
    if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))continue;
    const candidate=parsed as Record<string,unknown>;
    if(candidate.source!==item.source||candidate.comicId!==item.comicId)continue;
    const metadata=readOfflineComicMetadata(prefix===favoritePrefix?candidate:candidate.comicMetadata);
    if(!metadata)continue;
    // 收藏键已纳入同步快照，下载键不在写入集合中，须单独验证。
    if(prefix!==favoritePrefix)dependencies.set(key,raw);
    for(const field of metadataFields)if(item[field]===undefined)Object.assign(item,{[field]:metadata[field]});
    break;
  }
  return item;
}

/** 快照必须在计算合并前获取，以便提交时发现其间的阅读或收藏变化。 */
export function snapshotLocalComicRecords(storage:BatchStorage):LocalComicSnapshot {
  const snapshot:LocalComicSnapshot={histories:[],favorites:[],raw:new Map(),dependencies:new Map()};
  for(const key of storage.getAllKeys()){
    const isHistory=key.startsWith(historyPrefix),isFavorite=key.startsWith(favoritePrefix);if(!isHistory&&!isFavorite)continue;
    const raw=storage.getString(key);if(raw===undefined)throw new Error('同步快照读取期间数据变化');
    let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('本地同步记录损坏');}
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('本地同步记录损坏');
    const hydrated=isHistory?restoreLegacyHistory(value as ReadHistory,storage,snapshot.dependencies):value;
    const record=isHistory?historyToSync(hydrated as ReadHistory):favoriteToSync(value as FavoriteComic);
    if(key!==keyFor(isHistory?historyPrefix:favoritePrefix,record.source,record.comicId))throw new Error('本地同步记录身份不符');
    const hydratedRaw=JSON.stringify(hydrated);
    snapshot.raw.set(key,raw);(isHistory?snapshot.histories:snapshot.favorites).push({uniqueKey:record.uniqueKey,updatedAt:record.updatedAt,key,raw:isHistory&&hydratedRaw!==JSON.stringify(value)?hydratedRaw:raw});
  }
  return snapshot;
}

/** 只生成历史与收藏的批次，不触碰真实存储；其他数据类型仍需完整合并。 */
export function planLocalComicBatch(snapshot:LocalComicSnapshot,cloud:{histories:readonly HistorySyncRecord[];favorites:readonly ComicSyncRecord[]}):BatchChange[] {
  const histories=cloud.histories.map(record=>({uniqueKey:record.uniqueKey,updatedAt:record.updatedAt,key:keyFor(historyPrefix,record.source,record.comicId),raw:JSON.stringify(historyFromSync(record))}));
  const favorites=cloud.favorites.map(record=>({uniqueKey:record.uniqueKey,updatedAt:record.updatedAt,key:keyFor(favoritePrefix,record.source,record.comicId),raw:JSON.stringify(favoriteFromSync(record))}));
  const merged=[...mergeByUniqueKey(snapshot.histories,histories),...mergeByUniqueKey(snapshot.favorites,favorites)];
  return merged.flatMap(item=>{const expected=snapshot.raw.get(item.key)??null;return item.raw===expected?[]:[{key:item.key,expected,value:item.raw}];});
}
