import {planExtras,snapshotExtras} from './readerSyncExtras';
import {chapterPrefix} from '../reader/readChapter';
import {subscriptionStorageKey} from '../plugin/searchSubscriptionStore';
import {RecoverableBatchStorage,type BatchChange,type BatchStorage} from './recoverableBatch';
import type {SyncPreview} from './previewComicSync';
import {snapshotReaderSync,planReaderSyncBatch,type ReaderSyncSnapshot} from './planReaderSyncBatch';
import {parseSyncFolder,parseSyncLink,type SyncFolder,type SyncLink} from './folderLinkMerge';
import {planFolderLinkMerge} from './planFolderLinkMerge';
import {validateFolderLinkForCommit} from './validateFolderLinkPlan';
import {mergeFollowRecords,parseFollowRecord,type FollowRecord} from './followRecord';

const storageKey='reader:sync:folder-links:v1';
const followStorageKey='reader:sync:follows:v1';
export interface ExpandedSyncSnapshot {extras:ReturnType<typeof snapshotExtras>;reader:ReaderSyncSnapshot;folders:SyncFolder[];links:SyncLink[];expected:string|null;follows:FollowRecord[];followExpected:string|null}
function records(raw:Record<string,unknown>,key:string):unknown[] {const value=raw[key];if(value==null)return [];if(!Array.isArray(value))throw new Error(`同步数据 ${key} 格式无效`);return value;}

/** 读取阅读记录及产品书架、追更使用的同格式存储；同步入口尚未接入。 */
export function snapshotExpandedReaderSync(storage:BatchStorage):ExpandedSyncSnapshot {
  const extras=snapshotExtras(storage),reader=snapshotReaderSync(storage),expected=storage.getString(storageKey)??null,followExpected=storage.getString(followStorageKey)??null;
  let follows:FollowRecord[]=[];
  if(followExpected!==null){let data:unknown;try{data=JSON.parse(followExpected);}catch{throw new Error('本地追更同步记录损坏');}if(!data||typeof data!=='object'||Array.isArray(data)||(data as Record<string,unknown>).version!==1||!Array.isArray((data as Record<string,unknown>).follows))throw new Error('本地追更同步记录损坏');follows=((data as {follows:unknown[]}).follows).map(parseFollowRecord);if(new Set(follows.map(item=>item.uniqueKey)).size!==follows.length)throw new Error('本地追更同步记录重复');}
  if(expected===null)return {extras,reader,folders:[],links:[],expected,follows,followExpected};
  let value:unknown;try{value=JSON.parse(expected);}catch{throw new Error('本地文件夹同步记录损坏');}
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('本地文件夹同步记录损坏');
  const data=value as Record<string,unknown>;if(data.version!==1||!Array.isArray(data.folders)||!Array.isArray(data.links))throw new Error('本地文件夹同步记录损坏');
  const folders=data.folders.map(parseSyncFolder),links=data.links.map(parseSyncLink);validateFolderLinkForCommit(folders,links);
  return {extras,reader,folders,links,expected,follows,followExpected};
}

/** 组合预览批次；远端协议和完整冲突恢复尚未验证，不得用于真实同步。 */
export function planExpandedReaderSync(snapshot:ExpandedSyncSnapshot,preview:SyncPreview,clock:{deviceId:string;mergeNow:number;conflictNow:number;linkNow:number;folderNow:number;newSyncId:()=>string}):BatchChange[] {
  const folders=records(preview.raw,'folders'),links=records(preview.raw,'links');
  const planned=planFolderLinkMerge({...clock,localFolders:snapshot.folders,cloudFolders:folders,localLinks:snapshot.links,cloudLinks:links});
  validateFolderLinkForCommit(planned.folders,planned.links);
  const follows=mergeFollowRecords(snapshot.follows,records(preview.raw,'follows'));
  const reader=planReaderSyncBatch(snapshot.reader,{...preview,raw:{...preview.raw,folders:[],links:[],follows:[],searchSubscriptions:[],readChapters:[]}});
  reader.push(...planExtras(snapshot.extras,records(preview.raw,'searchSubscriptions'),records(preview.raw,'readChapters')));
  if(follows.length||snapshot.followExpected!==null){const value=JSON.stringify({version:1,follows});if(value!==snapshot.followExpected)reader.push({key:followStorageKey,expected:snapshot.followExpected,value});}
  if(!planned.folders.length&&!planned.links.length&&snapshot.expected===null)return reader;
  const value=JSON.stringify({version:1,folders:planned.folders,links:planned.links});
  return value===snapshot.expected?reader:[...reader,{key:storageKey,expected:snapshot.expected,value}];
}

/** 同步提交前核对全部已读键与键集合；仅供隔离存储原型使用。 */
export function commitExpandedReaderSync(storage:RecoverableBatchStorage,snapshot:ExpandedSyncSnapshot,changes:readonly BatchChange[]):void {
  const expected=new Map([...snapshot.reader.comics.raw,...snapshot.reader.preferences.raw]);
  const prefixes=['reader-history:v1:','reader-favorite:v1:','reader:comicPreference:v1:'];
  const keys=storage.getAllKeys().filter(key=>prefixes.some(prefix=>key.startsWith(prefix)));
  if(keys.length!==expected.size||keys.some(key=>!expected.has(key)||(storage.getString(key)??null)!==expected.get(key)))throw new Error('同步快照已变化，请重新合并');
  for(const [key,value] of snapshot.reader.comics.dependencies)if(storage.getString(key)!==value)throw new Error('同步快照已变化，请重新合并');
  if((storage.getString(storageKey)??null)!==snapshot.expected)throw new Error('同步快照已变化，请重新合并');
  if((storage.getString(followStorageKey)??null)!==snapshot.followExpected)throw new Error('同步快照已变化，请重新合并');
  const extraKeys=storage.getAllKeys().filter(key=>key===subscriptionStorageKey||key.startsWith(chapterPrefix));
  if(extraKeys.length!==snapshot.extras.raw.size||extraKeys.some(key=>!snapshot.extras.raw.has(key)||storage.getString(key)!==snapshot.extras.raw.get(key)))throw new Error('同步快照已变化，请重新合并');
  storage.commit(changes);
}
