import {prepareFolderLinkMerge} from './folderLinkMerge';
import {resolveFolderNameConflicts} from './folderConflictMerge';
import {repairFolderOrphans} from './folderOrphanRepair';

/** 源合并顺序的隔离方案；尚未验证源端真实数据或接入持久化。 */
export function planFolderLinkMerge(input:{localFolders:readonly unknown[];cloudFolders:readonly unknown[];localLinks:readonly unknown[];cloudLinks:readonly unknown[];deviceId:string;mergeNow:number;conflictNow:number;linkNow:number;folderNow:number;newSyncId:()=>string}) {
  const prepared=prepareFolderLinkMerge({...input,now:input.mergeNow});
  const conflicts=resolveFolderNameConflicts({...prepared,deviceId:input.deviceId,now:input.conflictNow});
  return repairFolderOrphans({...conflicts,deviceId:input.deviceId,linkNow:input.linkNow,folderNow:input.folderNow,newSyncId:input.newSyncId});
}
