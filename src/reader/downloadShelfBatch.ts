import type {FolderShelfStore} from './folderShelfStore';
export type DownloadBatchSelection={folderIds:readonly string[];comics:readonly {source:string;comicId:string}[];from:string|null};

/** 已知目录冲突先校验；各项独立执行，失败时调用方刷新已完成部分。 */
export function copyDownloadBatchToTargets(store:FolderShelfStore,selection:DownloadBatchSelection,targets:readonly (string|null)[]):void{
 const unique=[...new Set(targets)];if(!unique.length)throw new Error('请选择目标文件夹');
 for(const target of unique)store.validateFolderTransfers('download',selection.folderIds,target,'copy');
 for(const target of unique){for(const id of selection.folderIds)store.copyFolder('download',id,target);for(const comic of selection.comics)store.copyDownload(selection.from,target,`${comic.source.trim()}:${comic.comicId}`);}
}
export function moveDownloadBatchToTargets(store:FolderShelfStore,selection:DownloadBatchSelection,targets:readonly (string|null)[]):void{
 const unique=[...new Set(targets)];if(!unique.length)throw new Error('请选择目标文件夹');
 if(selection.folderIds.length&&unique.length>1)throw new Error('文件夹只能移动到一个目标');
 for(const target of unique)store.validateFolderTransfers('download',selection.folderIds,target,'move');
 for(const id of selection.folderIds)store.moveFolder('download',id,unique[0]);
 for(const comic of selection.comics)store.moveDownloadToTargets(selection.from,unique,`${comic.source.trim()}:${comic.comicId}`);
}
