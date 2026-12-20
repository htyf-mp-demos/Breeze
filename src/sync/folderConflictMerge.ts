import {compareVersionVectors,mergeAndBumpVersionVectors,parseVersionVector} from './versionVector';
import type {SyncFolder,SyncLink} from './folderLinkMerge';

const vector=(value:{versionVectorJson:string})=>parseVersionVector(value.versionVectorJson);
const bump=(a:{versionVectorJson:string},b:{versionVectorJson:string}|null,device:string)=>JSON.stringify(mergeAndBumpVersionVectors(vector(a),b?vector(b):{},device));
const linkKey=(link:SyncLink,folder:string)=>`${link.comicUniqueKey}|${folder}|${link.typeData}`;
function winner<T extends {versionVectorJson:string;updatedAt:number}>(a:T,b:T,tie:(item:T)=>string):T {
  const relation=compareVersionVectors(vector(a),vector(b));
  if(relation==='leftDominates')return a;if(relation==='rightDominates')return b;
  return a.updatedAt===b.updatedAt?(tie(a)>=tie(b)?a:b):a.updatedAt>b.updatedAt?a:b;
}

/** 源同步中的同名文件夹冲突阶段；不含之后的孤儿修复和提交。 */
export function resolveFolderNameConflicts(input:{folders:readonly SyncFolder[];links:readonly SyncLink[];deviceId:string;now:number}):{folders:SyncFolder[];links:SyncLink[]} {
  const folders=input.folders.map(item=>({...item})),links=input.links.map(item=>({...item})),groups=new Map<string,SyncFolder[]>();
  for(const folder of folders){const group=groups.get(folder.uniqueKey)??[];group.push(folder);groups.set(folder.uniqueKey,group);}
  const tombstone=(root:SyncFolder)=>{
    const ids=new Set([root.syncId]),pending=[root.syncId];
    while(pending.length){const id=pending.pop()!;for(const child of folders)if(child.typeData===root.typeData&&child.parentSyncId===id&&!ids.has(child.syncId)){ids.add(child.syncId);pending.push(child.syncId);}}
    for(const folder of folders)if(folder.typeData===root.typeData&&folder.deletedAt==null&&ids.has(folder.syncId)){folder.versionVectorJson=bump(folder,null,input.deviceId);folder.deletedAt=input.now;folder.updatedAt=input.now;}
    for(const link of links)if(link.typeData===root.typeData&&link.deletedAt==null&&link.folderSyncId!=null&&ids.has(link.folderSyncId)){link.versionVectorJson=bump(link,null,input.deviceId);link.deletedAt=input.now;link.updatedAt=input.now;}
  };
  for(const group of groups.values()){
    if(group.length<2)continue;
    const keep=group.slice(1).reduce((current,item)=>winner(current,item,value=>value.syncId),group[0]);
    if(keep.deletedAt!=null)tombstone(keep);
    for(const lose of group){
      if(lose===keep)continue;
      if(keep.deletedAt!=null)tombstone(lose);
      else{
        keep.versionVectorJson=bump(keep,lose,input.deviceId);keep.updatedAt=input.now;
        for(const child of folders)if(child.deletedAt==null&&child.typeData===lose.typeData&&child.parentSyncId===lose.syncId){child.parentSyncId=keep.syncId;child.updatedAt=input.now;}
        for(let i=links.length-1;i>=0;i--){
          const item=links[i];if(item.deletedAt!=null||item.folderSyncId!==lose.syncId)continue;
          const other=links.find(value=>value.deletedAt==null&&value.folderSyncId===keep.syncId&&value.comicUniqueKey===item.comicUniqueKey&&value.typeData===item.typeData);
          if(other){const kept=winner(other,item,JSON.stringify),removed=kept===other?item:other;kept.versionVectorJson=bump(kept,removed,input.deviceId);kept.updatedAt=input.now;links.splice(links.indexOf(removed),1);if(kept.folderSyncId!==keep.syncId){kept.folderSyncId=keep.syncId;kept.uniqueKey=linkKey(kept,keep.syncId);}}
          else{item.folderSyncId=keep.syncId;item.uniqueKey=linkKey(item,keep.syncId);item.versionVectorJson=bump(item,null,input.deviceId);item.updatedAt=input.now;}
        }
      }
      const index=folders.indexOf(lose);if(index>=0)folders.splice(index,1);
    }
  }
  return {folders,links};
}
