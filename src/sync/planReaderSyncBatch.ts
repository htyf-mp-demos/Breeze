import type {SyncPreview} from './previewComicSync';
import type {ComicSyncRecord,HistorySyncRecord} from './comicRecordCodec';
import {planLocalComicBatch,snapshotLocalComicRecords,type LocalComicSnapshot} from './planLocalComicBatch';
import {planLocalPreferenceBatch,snapshotLocalPreferences,type LocalPreferenceSnapshot} from './planLocalPreferenceBatch';
import type {BatchChange,BatchStorage} from './recoverableBatch';

export interface ReaderSyncSnapshot {comics:LocalComicSnapshot;preferences:LocalPreferenceSnapshot}
/** 在网络请求前取本地快照；提交时必须检查期望值。 */
export function snapshotReaderSync(storage:BatchStorage):ReaderSyncSnapshot {
  return {comics:snapshotLocalComicRecords(storage),preferences:snapshotLocalPreferences(storage)};
}
function array(raw:Record<string,unknown>,key:string):Record<string,unknown>[] {
  const value=raw[key];if(value==null)return [];
  if(!Array.isArray(value)||value.some(item=>!item||typeof item!=='object'||Array.isArray(item)))throw new Error(`同步数据 ${key} 格式无效`);
  return value as Record<string,unknown>[];
}
/** 三类记录先全部计算，再提交到同一批次；未实现的非空类型阻止应用。 */
export function planReaderSyncBatch(snapshot:ReaderSyncSnapshot,preview:SyncPreview):BatchChange[] {
  for(const key of ['follows','folders','links','searchSubscriptions','readChapters'])if(array(preview.raw,key).length)throw new Error(`同步数据 ${key} 尚未支持`);
  const comics=planLocalComicBatch(snapshot.comics,{histories:array(preview.raw,'histories') as unknown as HistorySyncRecord[],favorites:array(preview.raw,'favorites') as unknown as ComicSyncRecord[]});
  const preferences=planLocalPreferenceBatch(snapshot.preferences,array(preview.raw,'readPreferences'));
  return [...comics,...preferences];
}
