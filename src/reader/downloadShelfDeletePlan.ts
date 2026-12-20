import type {SyncFolder,SyncLink} from '../sync/folderLinkMerge';
import type {OfflineComic} from './offlineLibrary';

export type DownloadDeleteSelection={allLocations?:boolean;folderIds:readonly string[];comics:readonly {source:string;comicId:string}[];from:string|null};
export type DownloadDeletePlan={folderIds:string[];linkKeys:string[];orphanComics:{source:string;comicId:string}[]};
const identity=(item:{source:string;comicId:string})=>`${item.source.trim()}:${item.comicId}`;

/** 只规划删除，不写入数据：删除子树链接后仍有引用的漫画必须保留文件。 */
export function planDownloadShelfDeletion(folders:readonly SyncFolder[],links:readonly SyncLink[],items:readonly OfflineComic[],selection:DownloadDeleteSelection):DownloadDeletePlan {
 const activeFolders=folders.filter(folder=>folder.typeData==='download'&&folder.deletedAt===null);
 if(selection.from!==null&&!activeFolders.some(folder=>folder.syncId===selection.from))throw new Error('当前下载文件夹不可用');
 const ids=new Set<string>();
 for(const id of selection.folderIds){const folder=activeFolders.find(item=>item.syncId===id);if(!folder||folder.parentSyncId!==selection.from)throw new Error('所选文件夹不在当前目录');ids.add(id);}
 // 包括已删除的中间节点，防止残留在墓碑子树中的活动链接被遗漏。
 let changed:boolean;do{changed=false;for(const folder of folders)if(folder.typeData==='download'&&folder.parentSyncId&&ids.has(folder.parentSyncId)&&!ids.has(folder.syncId)){ids.add(folder.syncId);changed=true;}}while(changed);
 const active=links.filter(link=>link.typeData==='download'&&link.deletedAt===null);
 const records=new Map(items.map(item=>[identity(item),{source:item.source,comicId:item.comicId}]));
 const removed=new Set(active.filter(link=>link.folderSyncId!==null&&ids.has(link.folderSyncId)).map(link=>link.uniqueKey));
 const affected=new Set(active.filter(link=>removed.has(link.uniqueKey)).map(link=>link.comicUniqueKey));
 for(const item of selection.comics){const key=identity(item);if(!records.has(key))throw new Error('所选下载不可用');const own=active.filter(link=>link.comicUniqueKey===key),current=own.find(link=>link.folderSyncId===selection.from);
  if(selection.allLocations){for(const link of own)removed.add(link.uniqueKey);affected.add(key);continue;}
  if(!current&&!(selection.from===null&&own.length===0))throw new Error('所选下载不在当前目录');
  if(current)removed.add(current.uniqueKey);affected.add(key);
 }
 const orphanComics=[...affected].filter(key=>!active.some(link=>link.comicUniqueKey===key&&!removed.has(link.uniqueKey))).map(key=>records.get(key)).filter((item):item is {source:string;comicId:string}=>!!item);
 return {folderIds:[...ids],linkKeys:[...removed],orphanComics};
}
