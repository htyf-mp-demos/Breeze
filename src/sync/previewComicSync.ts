import {Buffer} from 'buffer';
import type {FavoriteComic} from '../reader/favoriteStore';
import type {ReadHistory} from '../reader/readHistory';
import {favoriteFromSync,historyFromSync,type ComicSyncRecord,type HistorySyncRecord} from './comicRecordCodec';
import {decodeComicPayload,type AesCtrDecrypt} from './decodeComicPayload';
import {selectRemoteComicFile} from './remoteComicFiles';
import {preferenceFromSync,type SyncedPreferencePreview} from './preferenceRecordCodec';

type RecordObject=Record<string,unknown>;
export interface SyncPreview {path:string;histories:ReadHistory[];favorites:FavoriteComic[];readPreferences:SyncedPreferencePreview[];raw:RecordObject}
export interface ReadSyncRemote {listFiles():Promise<string[]>;readMd5():Promise<string>;readFile(path:string):Promise<Uint8Array>}

function records(data:RecordObject,key:string):RecordObject[]{
  const value=data[key];if(value==null)return [];
  if(!Array.isArray(value)||value.some(item=>!item||typeof item!=='object'||Array.isArray(item)))throw new Error(`同步数据 ${key} 格式无效`);
  return value as RecordObject[];
}

/** 只解析并返回快照，不修改任何本地或远端状态。 */
export async function previewComicSync(remote:ReadSyncRemote,decrypt:AesCtrDecrypt,checksum:(bytes:Uint8Array)=>string):Promise<SyncPreview|null>{
  const paths=await remote.listFiles(),md5=await remote.readMd5();
  const selected=await selectRemoteComicFile({paths,md5,download:path=>remote.readFile(path),checksum});if(!selected)return null;
  const bytes=Buffer.from(decodeComicPayload(selected.bytes,decrypt)),text=bytes.toString('utf8');
  if(!Buffer.from(text,'utf8').equals(bytes))throw new Error('同步数据不是有效的 UTF-8');
  const value:unknown=JSON.parse(text);
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('同步数据格式无效');
  const raw=value as RecordObject;if(raw.version!=='v1')throw new Error('不支持的同步数据版本');
  const histories=records(raw,'histories').map(value=>historyFromSync(value as unknown as HistorySyncRecord));
  const favorites=records(raw,'favorites').map(value=>favoriteFromSync(value as unknown as ComicSyncRecord));
  const readPreferences=records(raw,'readPreferences').map(preferenceFromSync);
  // 其余类型仍需源端完整模型及版本向量合并，预览保留原始数据而不转换。
  for(const key of ['follows','folders','links','searchSubscriptions','readChapters'])records(raw,key);
  return {path:selected.path,histories,favorites,readPreferences,raw};
}
