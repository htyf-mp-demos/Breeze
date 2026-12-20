import type {SyncFolder,SyncLink} from './folderLinkMerge';

/** 提交前检查目标存储需要的约束；只检查，不修复或改写同步数据。 */
export function validateFolderLinkForCommit(folders:readonly SyncFolder[],links:readonly SyncLink[]):void {
  const folderIds=new Map<string,SyncFolder>(),folderKeys=new Set<string>(),linkKeys=new Set<string>();
  const vector=(raw:string)=>{
    let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('同步版本向量无效');}
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.values(value).some(v=>typeof v!=='number'||!Number.isSafeInteger(v)))throw new Error('同步版本向量无效');
  };
  for(const folder of folders){
    if(!folder.syncId||folderIds.has(folder.syncId))throw new Error('文件夹同步 ID 重复或为空');
    if(folderKeys.has(folder.uniqueKey))throw new Error('文件夹唯一键重复');
    if(folder.uniqueKey!==`${folder.parentSyncId??''}|${folder.name}|${folder.typeData}`)throw new Error('文件夹唯一键与父级不一致');
    vector(folder.versionVectorJson);folderIds.set(folder.syncId,folder);folderKeys.add(folder.uniqueKey);
  }
  for(const folder of folders){
    const visited=new Set<string>();let current:SyncFolder|undefined=folder;
    while(current?.parentSyncId){
      if(visited.has(current.syncId))throw new Error('文件夹父级存在循环');
      visited.add(current.syncId);const parent=folderIds.get(current.parentSyncId);
      if(!parent||parent.typeData!==current.typeData)throw new Error('文件夹父级不存在或类型不一致');
      if(current.deletedAt==null&&parent.deletedAt!=null)throw new Error('活动文件夹的父级已删除');
      current=parent;
    }
  }
  for(const link of links){
    if(linkKeys.has(link.uniqueKey))throw new Error('漫画链接唯一键重复');
    vector(link.versionVectorJson);linkKeys.add(link.uniqueKey);
    if(link.deletedAt!=null)continue;
    if(link.uniqueKey!==`${link.comicUniqueKey}|${link.folderSyncId??''}|${link.typeData}`)throw new Error('漫画链接唯一键与目录不一致');
    if(link.folderSyncId){const folder=folderIds.get(link.folderSyncId);if(!folder||folder.deletedAt!=null||folder.typeData!==link.typeData)throw new Error('活动漫画链接的目录不可用');}
  }
}
