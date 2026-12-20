import {compareVersionVectors,mergeAndBumpVersionVectors,parseVersionVector} from './versionVector';
import type {SyncFolder,SyncLink} from './folderLinkMerge';

const vector=(item:{versionVectorJson:string})=>parseVersionVector(item.versionVectorJson);
const bump=(a:{versionVectorJson:string},b:{versionVectorJson:string}|null,device:string)=>JSON.stringify(mergeAndBumpVersionVectors(vector(a),b?vector(b):{},device));
const key=(link:SyncLink,id:string|null)=>`${link.comicUniqueKey}|${id??''}|${link.typeData}`;
function legacyPath(value:string):string|null {const last=value.lastIndexOf('|'),previous=value.lastIndexOf('|',last-1);if(last<=0||previous<0)return null;const path=value.slice(previous+1,last);return path.startsWith('/')?path:null;}

/** 按源顺序先修链接，再处理失去父级的目录；仅返回隔离结果。 */
export function repairFolderOrphans(input:{folders:readonly SyncFolder[];links:readonly SyncLink[];deviceId:string;linkNow:number;folderNow:number;newSyncId:()=>string}):{folders:SyncFolder[];links:SyncLink[]} {
  const folders=input.folders.map(item=>({...item})),links=input.links.map(item=>({...item}));
  const byId=new Map<string,SyncFolder>(),children=new Map<string,SyncFolder[]>();
  for(const folder of folders){if(folder.syncId)byId.set(folder.syncId,folder);const id=folder.parentSyncId??'',list=children.get(id)??[];list.push(folder);children.set(id,list);}
  const reconcile=(link:SyncLink,folder:SyncFolder):boolean=>{
    if(folder.deletedAt==null)return true;
    const relation=compareVersionVectors(vector(link),vector(folder));
    const resurrect=relation==='leftDominates'||(relation!=='rightDominates'&&link.updatedAt>=folder.updatedAt);
    if(resurrect){folder.versionVectorJson=bump(link,folder,input.deviceId);folder.deletedAt=null;folder.updatedAt=input.linkNow;return true;}
    link.versionVectorJson=bump(link,folder,input.deviceId);link.deletedAt=input.linkNow;link.updatedAt=input.linkNow;return false;
  };
  for(const link of links){
    if(link.deletedAt!=null)continue;
    const existing=link.folderSyncId?byId.get(link.folderSyncId):undefined;
    if(existing){if(reconcile(link,existing))link.uniqueKey=key(link,existing.syncId);continue;}
    const path=legacyPath(link.uniqueKey);
    if(!path){link.folderSyncId=null;link.uniqueKey=key(link,null);continue;}
    let parent:string|null=null,deepest:SyncFolder|undefined;
    for(const segment of path.split('/').filter(Boolean)){
      const siblings:SyncFolder[]=children.get(parent??'')??[];
      let folder:SyncFolder|undefined=siblings.find(value=>value.name===segment&&value.typeData===link.typeData);
      if(!folder){
        const syncId=input.newSyncId();if(!syncId||byId.has(syncId))throw new Error('新文件夹同步 ID 无效');
        folder={syncId,parentSyncId:parent,uniqueKey:`${parent??''}|${segment}|${link.typeData}`,name:segment,typeData:link.typeData,versionVectorJson:bump(link,null,input.deviceId),deletedAt:null,createdAt:input.linkNow,updatedAt:input.linkNow};
        folders.push(folder);byId.set(syncId,folder);siblings.push(folder);children.set(parent??'',siblings);
      }else if(!reconcile(link,folder))break;
      parent=folder.syncId;deepest=folder;
    }
    if(link.deletedAt==null&&deepest){link.folderSyncId=deepest.syncId;link.uniqueKey=key(link,deepest.syncId);}
  }
  const active=new Map(folders.filter(folder=>folder.syncId&&folder.deletedAt==null).map(folder=>[folder.syncId,folder])),removed=new Set<string>();
  let changed:boolean;
  do{changed=false;for(const folder of folders){if(folder.deletedAt!=null||!folder.parentSyncId||active.has(folder.parentSyncId))continue;folder.versionVectorJson=bump(folder,null,input.deviceId);folder.deletedAt=input.folderNow;folder.updatedAt=input.folderNow;active.delete(folder.syncId);removed.add(folder.syncId);changed=true;}}while(changed);
  for(const link of links)if(link.deletedAt==null&&link.folderSyncId&&removed.has(link.folderSyncId)){link.versionVectorJson=bump(link,null,input.deviceId);link.deletedAt=input.folderNow;link.updatedAt=input.folderNow;}
  return {folders,links};
}
