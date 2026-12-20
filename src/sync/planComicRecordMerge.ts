import type {ReadHistory} from '../reader/readHistory';
import type {FavoriteComic} from '../reader/favoriteStore';
import {favoriteFromSync,favoriteToSync,historyFromSync,historyToSync,type ComicSyncRecord,type HistorySyncRecord} from './comicRecordCodec';
import {mergeByUniqueKey} from './mergeByUniqueKey';

/** 内存中构造源端 LWW 合并结果；调用方须先完成其他类型的事务合并。 */
export function planComicRecordMerge(input:{localHistories:readonly ReadHistory[];localFavorites:readonly FavoriteComic[];cloudHistories:readonly HistorySyncRecord[];cloudFavorites:readonly ComicSyncRecord[]}):{histories:ReadHistory[];favorites:FavoriteComic[]} {
  // 所有输入先完整校验，避免半途发现坏记录时得到可误用的部分结果。
  const localHistories=input.localHistories.map(historyToSync),localFavorites=input.localFavorites.map(favoriteToSync);
  for(const item of input.cloudHistories)historyFromSync(item);
  for(const item of input.cloudFavorites)favoriteFromSync(item);
  return {histories:mergeByUniqueKey(localHistories,input.cloudHistories).map(historyFromSync),favorites:mergeByUniqueKey(localFavorites,input.cloudFavorites).map(favoriteFromSync)};
}
