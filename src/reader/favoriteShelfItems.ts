import type {FavoriteComic} from './favoriteStore';
import type {SyncLink} from '../sync/folderLinkMerge';
/** 旧版收藏没有链接，保留在根目录；已有链接的漫画只显示在对应目录。 */
export function favoriteShelfItems(favorites:readonly FavoriteComic[],links:readonly SyncLink[],folderId:string|null):FavoriteComic[] {
 const active=links.filter(item=>item.typeData==='favorite'&&item.deletedAt===null);
 return favorites.filter(item=>{const id=`${item.source.trim()}:${item.comicId}`,own=active.filter(link=>link.comicUniqueKey===id);return own.some(link=>link.folderSyncId===folderId)||(folderId===null&&own.length===0);});
}
