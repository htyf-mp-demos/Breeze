import type {ReadHistory} from './readHistory';
import type {OfflineComic} from './offlineLibrary';
import type {FavoriteComic} from './favoriteStore';

/** 历史条目沿用源版章节副标题。 */
export function historyListItem(item:ReadHistory){
 return {id:item.comicId,title:item.title||item.comicId,data:{cover:item.cover??{},subtitle:item.chapterTitle,metadata:item.metadata??[]}};
}

/** 下载记录可缺少在线元数据，仍可从本地封面缓存展示。 */
export function downloadListItem(item:OfflineComic){
 return {id:item.comicId,title:item.title||item.comicId,data:{cover:item.comicMetadata?.cover??{},metadata:item.comicMetadata?.metadata??[]}};
}

export function favoriteListItem(item:FavoriteComic){
 return {id:item.comicId,title:item.title||item.comicId,data:{cover:item.cover??{},metadata:item.metadata??[]}};
}
