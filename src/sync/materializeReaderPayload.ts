import {subscriptionToCloud} from './readerSyncExtras';
import type {ReadHistory} from '../reader/readHistory';
import type {FavoriteComic} from '../reader/favoriteStore';
import {readComicPreferenceSync} from '../reader/comicPreference';
import {historyToSync,favoriteToSync} from './comicRecordCodec';
import {targetPreferenceToSource} from './readerPreferenceCodec';
import {snapshotExpandedReaderSync,type ExpandedSyncSnapshot} from './planExpandedReaderSync';
import type {BatchChange,BatchStorage} from './recoverableBatch';
import {timestampMicros} from './mergeByUniqueKey';

const folderKey='reader:sync:folder-links:v1',followKey='reader:sync:follows:v1',preferencePrefix='reader:comicPreference:v1:';
function descending<T extends {updatedAt:string}>(items:T[]):T[]{return items.sort((a,b)=>{const x=timestampMicros(a.updatedAt),y=timestampMicros(b.updatedAt);return x===y?0:x>y?-1:1;});}

/** 从快照与计划批次生成内存载荷，不读取或写入实际存储或网络。 */
export function materializeReaderPayload(snapshot:ExpandedSyncSnapshot,changes:readonly BatchChange[]) {
  const data=new Map<string,string>([...snapshot.reader.comics.raw,...snapshot.reader.preferences.raw,...snapshot.extras.raw]);
  if(snapshot.expected!==null)data.set(folderKey,snapshot.expected);if(snapshot.followExpected!==null)data.set(followKey,snapshot.followExpected);
  const seen=new Set<string>();
  for(const change of changes){if(seen.has(change.key)||(data.get(change.key)??null)!==change.expected)throw new Error('同步计划与快照不一致');seen.add(change.key);data.set(change.key,change.value);}
  const storage:BatchStorage={getString:key=>data.get(key),getAllKeys:()=>[...data.keys()],set:()=>{throw new Error('只读同步快照');}};
  const resolved=snapshotExpandedReaderSync(storage);
  const favorites=descending(resolved.reader.comics.favorites.map(item=>favoriteToSync(JSON.parse(item.raw) as FavoriteComic)));
  const histories=descending(resolved.reader.comics.histories.map(item=>historyToSync(JSON.parse(item.raw) as ReadHistory))).map(item=>({uniqueKey:item.uniqueKey,source:item.source,comicId:item.comicId,title:item.title,description:item.description,cover:item.cover,creator:item.creator,titleMeta:item.titleMeta,metadata:item.metadata,chapterId:item.chapterId,chapterTitle:item.chapterTitle,chapterOrder:item.chapterOrder,pageIndex:item.pageIndex,createdAt:item.createdAt,lastReadAt:item.lastReadAt,updatedAt:item.updatedAt,deleted:item.deleted,schemaVersion:item.schemaVersion}));
  const readPreferences=descending(resolved.reader.preferences.items.map(item=>{
    const id:unknown=JSON.parse(item.key.slice(preferencePrefix.length));if(!Array.isArray(id)||typeof id[0]!=='string'||typeof id[1]!=='string')throw new Error('本漫偏好身份损坏');
    const state=readComicPreferenceSync(storage,id[0],id[1]);if(!state)throw new Error('本漫偏好缺少有效同步时间');
    const raw=JSON.parse(item.raw) as {__sourcePatch?:Record<string,unknown>},patch=raw.__sourcePatch??{};
    return {uniqueKey:`${id[0]}:${id[1]}`,source:id[0],comicId:id[1],overridesJson:JSON.stringify(state.deleted?patch:targetPreferenceToSource(state.preference,patch)),updatedAt:state.updatedAt,deleted:state.deleted};
  }));
  const relevant=(type:string)=>{if(type==='favorite'||type==='history')return true;if(type==='download')return false;throw new Error('文件夹类型无效');};
  return {version:'v1',favorites,histories,follows:descending([...resolved.follows]),searchSubscriptions:descending(resolved.extras.subscriptions.map(subscriptionToCloud)),readChapters:descending([...resolved.extras.chapters]),folders:resolved.folders.filter(item=>relevant(item.typeData)),links:resolved.links.filter(item=>relevant(item.typeData)),readPreferences};
}
