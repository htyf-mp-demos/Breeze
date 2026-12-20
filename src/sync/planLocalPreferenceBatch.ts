import {readComicPreferenceSync} from '../reader/comicPreference';
import {mergeByUniqueKey} from './mergeByUniqueKey';
import {preferenceFromSync} from './preferenceRecordCodec';
import {targetPreferenceToSource} from './readerPreferenceCodec';
import type {BatchChange,BatchStorage} from './recoverableBatch';

const prefix='reader:comicPreference:v1:';
type Item={uniqueKey:string;updatedAt:string;key:string;raw:string};
export interface LocalPreferenceSnapshot {items:Item[];raw:Map<string,string>}

/** 旧偏好没有更新时间，必须在应用同步前另行处理，不能伪造时间。 */
export function snapshotLocalPreferences(storage:BatchStorage):LocalPreferenceSnapshot {
  const result:LocalPreferenceSnapshot={items:[],raw:new Map()};
  for(const key of storage.getAllKeys()){
    if(!key.startsWith(prefix))continue;
    let id:unknown;try{id=JSON.parse(key.slice(prefix.length));}catch{throw new Error('本漫偏好身份损坏');}
    if(!Array.isArray(id)||id.length!==2||typeof id[0]!=='string'||!id[0]||id[0].trim()!==id[0]||typeof id[1]!=='string'||!id[1])throw new Error('本漫偏好身份损坏');
    const raw=storage.getString(key),state=readComicPreferenceSync(storage,id[0],id[1]);
    if(raw===undefined||!state)throw new Error('本漫偏好缺少有效同步时间');
    const value:unknown=JSON.parse(raw),patch=(value as Record<string,unknown>).__sourcePatch;
    if(patch!==undefined&&(!patch||typeof patch!=='object'||Array.isArray(patch)))throw new Error('本漫偏好源字段损坏');
    if(!state.deleted)targetPreferenceToSource(state.preference,(patch??{}) as Record<string,unknown>);
    result.raw.set(key,raw);result.items.push({uniqueKey:`${id[0]}:${id[1]}`,updatedAt:state.updatedAt,key,raw});
  }
  return result;
}

/** 生成稀疏偏好批次，源端未映射字段保存在本地以免下次同步丢失。 */
export function planLocalPreferenceBatch(snapshot:LocalPreferenceSnapshot,cloud:readonly Record<string,unknown>[]):BatchChange[] {
  const remote=cloud.map(value=>{
    const item=preferenceFromSync(value),key=prefix+JSON.stringify([item.source,item.comicId]);
    const raw=JSON.stringify({...item.preference,__sourcePatch:item.sourcePatch,__sync:{updatedAt:item.updatedAt,deleted:item.deleted}});
    return {uniqueKey:`${item.source}:${item.comicId}`,updatedAt:item.updatedAt,key,raw};
  });
  return mergeByUniqueKey(snapshot.items,remote).flatMap(item=>{const expected=snapshot.raw.get(item.key)??null;return expected===item.raw?[]:[{key:item.key,expected,value:item.raw}];});
}
