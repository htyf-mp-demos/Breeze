import {mergeVersionedRecords} from './versionVector';

/** 与源 ObjectBox 的同步 JSON 字段顺序一致；本地 id 不参与冲突排序。 */
export interface SyncFolder {sortOrder?:number|null;syncId:string;parentSyncId:string|null;uniqueKey:string;name:string;typeData:string;versionVectorJson:string;deletedAt:number|null;createdAt:number;updatedAt:number}
export interface SyncLink {uniqueKey:string;comicUniqueKey:string;folderSyncId:string|null;typeData:string;versionVectorJson:string;deletedAt:number|null;createdAt:number;updatedAt:number}
const map=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('同步文件夹或链接格式无效');return value as Record<string,unknown>;};
const string=(value:unknown):string=>{if(typeof value!=='string')throw new Error('同步文件夹或链接字符串无效');return value;};
const nullableString=(value:unknown):string|null=>value==null?null:string(value);
const integer=(value:unknown):number=>{if(typeof value!=='number'||!Number.isSafeInteger(Math.trunc(value)))throw new Error('同步文件夹或链接时间无效');return Math.trunc(value);};
const nullableInteger=(value:unknown):number|null=>value==null?null:integer(value);

export function parseSyncFolder(value:unknown):SyncFolder {
  const v=map(value);
  return {...(v.sortOrder===undefined?{}:{sortOrder:nullableInteger(v.sortOrder)}),syncId:v.syncId==null?'':string(v.syncId),parentSyncId:nullableString(v.parentSyncId),uniqueKey:string(v.uniqueKey),name:string(v.name),typeData:string(v.typeData),versionVectorJson:string(v.versionVectorJson),deletedAt:nullableInteger(v.deletedAt),createdAt:integer(v.createdAt),updatedAt:integer(v.updatedAt)};
}
export function parseSyncLink(value:unknown):SyncLink {
  const v=map(value);
  return {uniqueKey:string(v.uniqueKey),comicUniqueKey:string(v.comicUniqueKey),folderSyncId:nullableString(v.folderSyncId),typeData:string(v.typeData),versionVectorJson:string(v.versionVectorJson),deletedAt:nullableInteger(v.deletedAt),createdAt:integer(v.createdAt),updatedAt:integer(v.updatedAt)};
}
function mergeByKey<T extends {versionVectorJson:string;updatedAt:number}>(local:T[],cloud:T[],key:(item:T)=>string,deviceId:string,now:number):T[] {
  // 同一侧重复身份无法判断哪条数据应保留，不能让 Map 静默丢弃记录。
  const unique=(items:T[])=>{const keys=new Set<string>();for(const item of items){const id=key(item);if(keys.has(id))throw new Error('同步文件夹或链接身份重复');keys.add(id);}};
  unique(local);unique(cloud);
  const a=new Map(local.map(item=>[key(item),item])),b=new Map(cloud.map(item=>[key(item),item]));
  return [...new Set([...a.keys(),...b.keys()])].map(id=>{const left=a.get(id),right=b.get(id);return left&&right?mergeVersionedRecords(left,right,deviceId,now,JSON.stringify):left??right!;});
}
function oldFolderPath(key:string,type:string):string|null {const suffix=`|${type}`;return key.endsWith(suffix)?key.slice(0,-suffix.length):null;}
function oldLinkPath(key:string):string|null {const last=key.lastIndexOf('|'),before=key.lastIndexOf('|',last-1);if(last<=0||before<0)return null;const path=key.slice(before+1,last);return path.startsWith('/')?path:null;}

/** 只完成源合并的身份、版本与旧路径阶段；调用方不得直接提交结果。 */
export function prepareFolderLinkMerge(input:{localFolders:readonly unknown[];cloudFolders:readonly unknown[];localLinks:readonly unknown[];cloudLinks:readonly unknown[];deviceId:string;now:number;newSyncId:()=>string}):{folders:SyncFolder[];links:SyncLink[]} {
  const folder=(raw:unknown)=>{const item=parseSyncFolder(raw);if(!item.syncId){item.syncId=input.newSyncId();if(!item.syncId)throw new Error('文件夹同步 ID 为空');}return item;};
  const localFolders=input.localFolders.map(folder),cloudFolders=input.cloudFolders.map(folder);
  const localTypes=new Map(localFolders.map(item=>[item.syncId,item.typeData]));
  for(const item of cloudFolders){const type=localTypes.get(item.syncId);if(type!==undefined&&type!==item.typeData)throw new Error('同步文件夹 ID 的类型不一致');}
  const folders=mergeByKey(localFolders,cloudFolders,item=>item.syncId,input.deviceId,input.now);
  const byKey=new Map(folders.map(item=>[item.uniqueKey,item]));
  for(const item of folders){if(item.parentSyncId||!item.uniqueKey.startsWith('/'))continue;const path=oldFolderPath(item.uniqueKey,item.typeData);if(!path)continue;const trimmed=path.endsWith('/')?path.slice(0,-1):path,index=trimmed.lastIndexOf('/'),parentPath=index<=0?'':trimmed.slice(0,index),parent=byKey.get(`${parentPath}|${item.typeData}`);if(parentPath&&parent&&parent.deletedAt==null)item.parentSyncId=parent.syncId;}
  const link=(raw:unknown)=>{const item=parseSyncLink(raw);if(!item.folderSyncId){const path=oldLinkPath(item.uniqueKey),folder=path?byKey.get(`${path}|${item.typeData}`):undefined;if(folder)item.folderSyncId=folder.syncId;}return item;};
  const links=mergeByKey(input.localLinks.map(link),input.cloudLinks.map(link),item=>`${item.comicUniqueKey}|${item.folderSyncId??''}|${item.typeData}`,input.deviceId,input.now);
  for(const item of folders)item.uniqueKey=`${item.parentSyncId??''}|${item.name}|${item.typeData}`;
  return {folders,links};
}
