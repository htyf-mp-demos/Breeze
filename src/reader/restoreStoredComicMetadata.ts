import type {ReadHistoryStore} from './readHistory';
import type {OfflineLibrary} from './offlineLibrary';

/** 获取在线详情后，仅为该漫画的旧记录补齐缺失数据。 */
export function restoreStoredComicMetadata(history:ReadHistoryStore,downloads:OfflineLibrary,source:string,comicId:string,detail:unknown):void {
  history.fillMissingMetadata(source,comicId,detail);
  const downloaded=downloads.get(source,comicId);
  if(downloaded&&!downloaded.comicMetadata)downloads.updateMetadata(source,comicId,detail);
}
