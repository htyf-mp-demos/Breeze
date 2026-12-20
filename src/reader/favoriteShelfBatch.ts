import type {FolderShelfStore} from './folderShelfStore';

export interface FavoriteBatchSelection {folderIds:readonly string[];comics:readonly {source:string;comicId:string}[];from:string|null}
/** 与源端顺序一致逐项执行；调用方需在失败时刷新，因为先前操作可能已成功。 */
export function transferFavoriteBatch(store:FolderShelfStore,selection:FavoriteBatchSelection,target:string|null,mode:'copy'|'move'):void {
 store.validateFolderTransfers('favorite',selection.folderIds,target,mode);
 for(const id of selection.folderIds)if(mode==='copy')store.copyFolder('favorite',id,target);else store.moveFolder('favorite',id,target);
 for(const item of selection.comics){const id=`${item.source.trim()}:${item.comicId}`;if(mode==='copy')store.copyFavorite(target,id);else store.moveComic('favorite',selection.from,target,id);}
}
/** 复制可选择多个目标；先检查所有目标，避免已知错误产生部分复制。 */
export function copyFavoriteBatchToTargets(store:FolderShelfStore,selection:FavoriteBatchSelection,targets:readonly (string|null)[]):void {
 const unique=[...new Set(targets)];if(!unique.length)throw new Error('请选择目标收藏夹');
 for(const target of unique)store.validateFolderTransfers('favorite',selection.folderIds,target,'copy');
 for(const target of unique)transferFavoriteBatch(store,selection,target,'copy');
}
export function moveFavoriteBatchToTargets(store:FolderShelfStore,selection:FavoriteBatchSelection,targets:readonly (string|null)[]):void {
 const unique=[...new Set(targets)];if(!unique.length)throw new Error('请选择目标收藏夹');
 if(selection.folderIds.length&&unique.length>1)throw new Error('文件夹只能移动到一个目标');
 for(const target of unique)store.validateFolderTransfers('favorite',selection.folderIds,target,'move');
 if(selection.folderIds.length)for(const id of selection.folderIds)store.moveFolder('favorite',id,unique[0]);
 for(const item of selection.comics)store.moveFavoriteToTargets(selection.from,unique,`${item.source.trim()}:${item.comicId}`);
}
export function deleteFavoriteBatch(store:FolderShelfStore,selection:FavoriteBatchSelection):void {
 for(const id of selection.folderIds)store.deleteFavoriteFolder(id);
 for(const item of selection.comics)store.removeFavoriteLink(selection.from,item.source,item.comicId);
}
