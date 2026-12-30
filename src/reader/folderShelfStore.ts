import type {HistoryStorage} from './readHistory';
import {parseSyncFolder,parseSyncLink,type SyncFolder,type SyncLink} from '../sync/folderLinkMerge';
import {validateFolderLinkForCommit} from '../sync/validateFolderLinkPlan';
import {mergeAndBumpVersionVectors,parseVersionVector} from '../sync/versionVector';
import type {BatchChange} from '../sync/recoverableBatch';
import {planDownloadShelfDeletion,type DownloadDeleteSelection} from './downloadShelfDeletePlan';
import {readOfflineChapter,type OfflineComic,type OfflineChapter} from './offlineLibrary';
import {assertNoPendingDownloadCleanup,downloadCleanupChange} from './downloadDeleteJournal';
import {comicImportGuardChange} from './comicImportTransactionAdapter';
import type {FavoriteComic} from './favoriteStore';

export type ShelfType='favorite'|'history'|'download';
const key='reader:sync:folder-links:v1';
interface ShelfData {folders:SyncFolder[];links:SyncLink[]}

/** 文件夹与链接采用同步原型的同一份记录，单次操作只写入一次。 */
export class FolderShelfStore {
  constructor(private readonly storage:HistoryStorage,private readonly deviceId:string,private readonly newSyncId:()=>string,private readonly now:()=>number=Date.now) {
    if(!deviceId)throw new Error('设备 ID 为空');
  }
  private read():ShelfData {
    const raw=this.storage.getString(key);if(raw===undefined)return {folders:[],links:[]};
    let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('本地文件夹记录损坏');}
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('本地文件夹记录损坏');
    const data=value as Record<string,unknown>;
    if(data.version!==1||!Array.isArray(data.folders)||!Array.isArray(data.links))throw new Error('本地文件夹记录损坏');
    const result={folders:data.folders.map(parseSyncFolder),links:data.links.map(parseSyncLink)};
    validateFolderLinkForCommit(result.folders,result.links);return result;
  }
  private write(data:ShelfData):void {validateFolderLinkForCommit(data.folders,data.links);this.storage.set(key,JSON.stringify({version:1,...data}));}
  private time():number {const value=this.now();if(!Number.isSafeInteger(value)||value<0)throw new Error('文件夹时间无效');return value;}
  private bump(vector:string):string {return JSON.stringify(mergeAndBumpVersionVectors(parseVersionVector(vector),{},this.deviceId));}
  private parent(data:ShelfData,type:ShelfType,parentId:string|null):void {
    if(parentId!==null&&!data.folders.some(item=>item.syncId===parentId&&item.typeData===type&&item.deletedAt===null))throw new Error('目标文件夹不可用');
  }
  /** 读取目标选择器所需的活动目录。一次读取可避免逐级反序列化整个 MMKV 记录。 */
  folders(type:ShelfType):SyncFolder[]{
    return this.read().folders.filter(folder=>folder.typeData===type&&folder.deletedAt===null).sort((a,b)=>b.createdAt-a.createdAt);
  }
  /** 文件夹封面为本机覆盖值，失效时视图回退到最新直接链接。 */
  folderCover(type:ShelfType,id:string):string|undefined{
    return this.storage.getString('bookshelf:cover:'+type+':'+id)||undefined;
  }
  /** 只保存漫画身份，不复制图片。空值恢复自动封面。 */
  setFolderCover(type:ShelfType,id:string,comic?:string){
    if(comic&&!this.links(type,id).some(link=>link.comicUniqueKey===comic))throw new Error('漫画已移出文件夹');
    this.storage.set('bookshelf:cover:'+type+':'+id,comic??'');
  }
  private ensureLink(data:ShelfData,type:ShelfType,folderSyncId:string|null,comicUniqueKey:string,now:number){
    const uniqueKey=`${comicUniqueKey}|${folderSyncId??''}|${type}`;
    const existing=data.links.find(link=>link.uniqueKey===uniqueKey);
    if(!existing)data.links.push({typeData:type,uniqueKey,folderSyncId,comicUniqueKey,versionVectorJson:JSON.stringify({[this.deviceId]:1}),createdAt:now,updatedAt:now,deletedAt:null});
    else if(existing.deletedAt!==null)Object.assign(existing,{createdAt:now,updatedAt:now,deletedAt:null,versionVectorJson:this.bump(existing.versionVectorJson)});
  }
  /** 平铺视图没有唯一来源，复制保留全部旧链接，移动仅保留目标。一次写入防止丢失最后一个引用。 */
  transferFlat(type:'favorite'|'download',comics:readonly {source:string;comicId:string}[],targets:readonly (string|null)[],mode:'copy'|'move'){
    if(!targets.length)throw new Error('请选择目标文件夹');
    const data=this.read(),now=this.time();
    for(const target of targets)this.parent(data,type,target);
    for(const item of comics){
      const key=item.source.trim()+':'+item.comicId;
      const old=data.links.filter(link=>link.deletedAt===null&&link.typeData===type&&link.comicUniqueKey===key);
      if(!old.length&&mode==='copy')this.ensureLink(data,type,null,key,now);
      for(const target of targets)this.ensureLink(data,type,target,key,now);
      if(mode==='move')for(const link of old)if(!targets.includes(link.folderSyncId))Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    }
    this.write(data);
  }
  /** 解散同级目录，将直接漫画及子树提升一级。保留子树 ID，重名含墓碑从 (2) 起避让。 */
  dissolveFolders(type:'favorite'|'download',parent:string|null,ids:readonly string[]){
    const data=this.read(),now=this.time();
    this.parent(data,type,parent);
    const retire=(entry:SyncFolder|SyncLink)=>Object.assign(entry,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(entry.versionVectorJson)});
    // 必须先校验整批。否则先提升的子目录在第二次检查时会被误认作原本的同级目录。
    const selected=Array.from(new Set(ids),id=>{
      const folder=data.folders.find(f=>f.syncId===id&&f.typeData===type&&f.parentSyncId===parent&&f.deletedAt===null);
      if(!folder)throw new Error('所选文件夹不在当前目录');
      return folder;
    });
    for(const folder of selected){
      const id=folder.syncId;
      for(const link of data.links.filter(l=>l.typeData===type&&l.folderSyncId===id&&l.deletedAt===null)){
        this.ensureLink(data,type,parent,link.comicUniqueKey,now);
        retire(link);
      }
      for(const child of data.folders.filter(f=>f.parentSyncId===id&&f.typeData===type&&f.deletedAt===null)){
        let name=child.name,suffix=1;
        const key=()=>`${parent??''}|${name}|${type}`;
        while(data.folders.some(f=>f.uniqueKey===key()))name=child.name+' ('+(++suffix)+')';
        Object.assign(child,{name,uniqueKey:key(),sortOrder:null,parentSyncId:parent,updatedAt:now,versionVectorJson:this.bump(child.versionVectorJson)});
      }
      retire(folder);
    }
    this.write(data);
  }
  private siblings(data:ShelfData,type:ShelfType,parentId:string|null,ascending:boolean){
    this.parent(data,type,parentId);
    return data.folders.filter(item=>item.typeData===type&&item.parentSyncId===parentId&&item.deletedAt===null)
      .sort((a,b)=>((a.sortOrder??Infinity)-(b.sortOrder??Infinity))||(ascending?a.createdAt-b.createdAt:b.createdAt-a.createdAt));
  }
  reorder(type:ShelfType,parentId:string|null,ids:readonly string[]|null,ascending=false){
    const data=this.read(),folders=this.siblings(data,type,parentId,ascending);
    const remaining=new Map(folders.map(folder=>[folder.syncId,folder]));
    const ordered:SyncFolder[]=[];
    for(const id of ids??[]){
      const folder=remaining.get(id);
      if(folder){ordered.push(folder);remaining.delete(id);}
    }
    ordered.push(...remaining.values());
    let changed=false;
    const now=this.time();
    ordered.forEach((folder,index)=>{
      const order=ids===null?null:index;
      if((folder.sortOrder??null)===order)return;
      folder.sortOrder=order;
      folder.updatedAt=now;
      folder.versionVectorJson=this.bump(folder.versionVectorJson);
      changed=true;
    });
    if(changed)this.write(data);
  }
  children(type:ShelfType,parentId:string|null=null,ascending=false):SyncFolder[] {
    return this.siblings(this.read(),type,parentId,ascending);
  }
  links(type:ShelfType,parentId:string|null=null):SyncLink[] {
    const data=this.read();this.parent(data,type,parentId);
    return data.links.filter(item=>item.typeData===type&&item.folderSyncId===parentId&&item.deletedAt===null).sort((a,b)=>b.createdAt-a.createdAt);
  }
  allLinks(type:ShelfType):SyncLink[] {return this.read().links.filter(item=>item.typeData===type&&item.deletedAt===null);}
  /** 整本下载被删除后移除所有目录链接，避免重下载时复活旧目录归属。 */
  removeAllDownloadLinks(source:string,comicId:string):void {
    const comicUniqueKey=`${source.trim()}:${comicId}`,data=this.read(),before=data.links.length;
    data.links=data.links.filter(link=>link.typeData!=='download'||link.comicUniqueKey!==comicUniqueKey);
    if(data.links.length!==before)this.write(data);
  }
  /** 批量操作前检查全部目录目标，避免已知冲突导致执行到一半才失败。 */
  validateFolderTransfers(type:ShelfType,ids:readonly string[],targetId:string|null,mode:'copy'|'move'):void {
    const data=this.read();this.parent(data,type,targetId);
    for(const id of ids){const folder=data.folders.find(item=>item.syncId===id&&item.typeData===type&&item.deletedAt===null);if(!folder)throw new Error('所选文件夹不可用');
      let cursor=targetId;while(cursor!==null){if(cursor===id)throw new Error('不能操作文件夹到自身或子目录');cursor=data.folders.find(item=>item.syncId===cursor)?.parentSyncId??null;}
      if(mode==='move'&&data.folders.some(item=>item.syncId!==id&&item.uniqueKey===`${targetId??''}|${folder.name}|${type}`&&item.deletedAt===null))throw new Error('目标文件夹名称已存在');
    }
  }
  create(type:ShelfType,parentId:string|null,name:string):SyncFolder {
    const safe=name.trim();if(!safe)throw new Error('文件夹名称不能为空');if(safe.includes('/'))throw new Error('文件夹名称不能包含 /');
    const data=this.read();this.parent(data,type,parentId);
    const uniqueKey=`${parentId??''}|${safe}|${type}`,existing=data.folders.find(item=>item.uniqueKey===uniqueKey),now=this.time();
    if(existing){if(existing.deletedAt===null)throw new Error('文件夹名称已存在');Object.assign(existing,{name:safe,deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});this.write(data);return existing;}
    const syncId=this.newSyncId();if(!syncId||data.folders.some(item=>item.syncId===syncId))throw new Error('文件夹同步 ID 无效');
    const folder:SyncFolder={syncId,parentSyncId:parentId,uniqueKey,name:safe,typeData:type,versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now};
    data.folders.push(folder);this.write(data);return folder;
  }
  rename(type:ShelfType,id:string,name:string):void {
    const safe=name.trim();if(!safe)return;if(safe.includes('/'))throw new Error('文件夹名称不能包含 /');
    const data=this.read(),folder=data.folders.find(item=>item.syncId===id&&item.typeData===type&&item.deletedAt===null);if(!folder)return;
    const uniqueKey=`${folder.parentSyncId??''}|${safe}|${type}`,duplicate=data.folders.find(item=>item.uniqueKey===uniqueKey&&item.syncId!==id);
    if(duplicate?.deletedAt===null)throw new Error('文件夹名称已存在');
    if(duplicate)data.folders=data.folders.filter(item=>item!==duplicate);
    folder.name=safe;folder.uniqueKey=uniqueKey;folder.updatedAt=this.time();folder.versionVectorJson=this.bump(folder.versionVectorJson);this.write(data);
  }
  addComic(type:ShelfType,parentId:string|null,comicUniqueKey:string):SyncLink {
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const data=this.read();this.parent(data,type,parentId);
    const uniqueKey=`${comicUniqueKey}|${parentId??''}|${type}`,existing=data.links.find(item=>item.uniqueKey===uniqueKey);
    if(existing&&existing.deletedAt===null)return existing;
    const now=this.time();
    if(existing){Object.assign(existing,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});this.write(data);return existing;}
    const link:SyncLink={uniqueKey,comicUniqueKey,folderSyncId:parentId,typeData:type,versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now};
    data.links.push(link);this.write(data);return link;
  }
  /** 保持文件夹和后代的同步 ID；不能移入自身或后代。 */
  moveFolder(type:ShelfType,id:string,targetId:string|null):void {
    const data=this.read();this.parent(data,type,targetId);
    const folder=data.folders.find(item=>item.syncId===id&&item.typeData===type&&item.deletedAt===null);if(!folder)return;
    let cursor=targetId;
    while(cursor!==null){if(cursor===id)throw new Error('不能移动文件夹到自身或子目录');cursor=data.folders.find(item=>item.syncId===cursor)?.parentSyncId??null;}
    const uniqueKey=`${targetId??''}|${folder.name}|${type}`,duplicate=data.folders.find(item=>item.uniqueKey===uniqueKey&&item.syncId!==id);
    if(duplicate?.deletedAt===null)throw new Error('目标文件夹名称已存在');
    if(duplicate)data.folders=data.folders.filter(item=>item!==duplicate);
    if(folder.parentSyncId!==targetId)folder.sortOrder=null;
    folder.parentSyncId=targetId;folder.uniqueKey=uniqueKey;folder.updatedAt=this.time();folder.versionVectorJson=this.bump(folder.versionVectorJson);this.write(data);
  }
  /** 递归复制活动目录及链接，新目录拥有独立同步 ID。 */
  copyFolder(type:ShelfType,id:string,targetId:string|null):SyncFolder|null {
    const data=this.read();this.parent(data,type,targetId);
    const source=data.folders.find(item=>item.syncId===id&&item.typeData===type&&item.deletedAt===null);if(!source)return null;
    let cursor=targetId;
    while(cursor!==null){if(cursor===id)throw new Error('不能复制文件夹到自身或子目录');cursor=data.folders.find(item=>item.syncId===cursor)?.parentSyncId??null;}
    const originalFolders=[...data.folders],originalLinks=[...data.links],now=this.time();
    const copy=(item:SyncFolder,parentId:string|null):SyncFolder=>{
      let name=item.name,suffix=1,uniqueKey=`${parentId??''}|${name}|${type}`;
      while(data.folders.some(folder=>folder.uniqueKey===uniqueKey)){name=`${item.name} (${++suffix})`;uniqueKey=`${parentId??''}|${name}|${type}`;}
      const syncId=this.newSyncId();if(!syncId||data.folders.some(folder=>folder.syncId===syncId))throw new Error('文件夹同步 ID 无效');
      const folder:SyncFolder={syncId,parentSyncId:parentId,sortOrder:parentId===targetId?null:item.sortOrder,uniqueKey,name,typeData:type,versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now};data.folders.push(folder);
      for(const link of originalLinks.filter(link=>link.typeData===type&&link.folderSyncId===item.syncId&&link.deletedAt===null))data.links.push({uniqueKey:`${link.comicUniqueKey}|${syncId}|${type}`,comicUniqueKey:link.comicUniqueKey,folderSyncId:syncId,typeData:type,versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
      for(const child of originalFolders.filter(child=>child.typeData===type&&child.parentSyncId===item.syncId&&child.deletedAt===null))copy(child,syncId);
      return folder;
    };
    const result=copy(source,targetId);this.write(data);return result;
  }
  /** 先建立目标链接，再移除旧链接，避免移动时短暂丢失漫画引用。 */
  moveComic(type:ShelfType,fromId:string|null,targetId:string|null,comicUniqueKey:string):void {
    if(fromId===targetId)return;
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const data=this.read();this.parent(data,type,fromId);this.parent(data,type,targetId);
    const oldKey=`${comicUniqueKey}|${fromId??''}|${type}`,newKey=`${comicUniqueKey}|${targetId??''}|${type}`;
    const old=data.links.find(item=>item.uniqueKey===oldKey&&item.deletedAt===null),target=data.links.find(item=>item.uniqueKey===newKey),now=this.time();
    if(!target)data.links.push({uniqueKey:newKey,comicUniqueKey,folderSyncId:targetId,typeData:type,versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
    else if(target.deletedAt!==null)Object.assign(target,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(target.versionVectorJson)});
    if(old){if(type==='download')data.links=data.links.filter(item=>item!==old);else Object.assign(old,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(old.versionVectorJson)});}
    this.write(data);
  }
  /** 源端对原目录目标跳过；只要存在其他目标，就会移除来源链接。 */
  moveFavoriteToTargets(fromId:string|null,targetIds:readonly (string|null)[],comicUniqueKey:string):void {
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const targets=[...new Set(targetIds)];if(!targets.length)throw new Error('请选择目标收藏夹');
    const data=this.read();this.parent(data,'favorite',fromId);for(const target of targets)this.parent(data,'favorite',target);
    const now=this.time(),oldKey=`${comicUniqueKey}|${fromId??''}|favorite`,old=data.links.find(item=>item.uniqueKey===oldKey&&item.deletedAt===null);
    for(const target of targets){if(target===fromId)continue;const uniqueKey=`${comicUniqueKey}|${target??''}|favorite`,link=data.links.find(item=>item.uniqueKey===uniqueKey);
      if(!link)data.links.push({uniqueKey,comicUniqueKey,folderSyncId:target,typeData:'favorite',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
      else if(link.deletedAt!==null)Object.assign(link,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    }
    if(old&&targets.some(target=>target!==fromId))Object.assign(old,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(old.versionVectorJson)});
    this.write(data);
  }
  /** 旧收藏无链接时先补根链接，使复制后根目录仍保留原漫画。 */
  copyFavorite(targetId:string|null,comicUniqueKey:string):void {
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const data=this.read();this.parent(data,'favorite',targetId);const now=this.time();
    const add=(parentId:string|null)=>{const uniqueKey=`${comicUniqueKey}|${parentId??''}|favorite`,existing=data.links.find(item=>item.uniqueKey===uniqueKey);
      if(existing){if(existing.deletedAt!==null)Object.assign(existing,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});return;}
      data.links.push({uniqueKey,comicUniqueKey,folderSyncId:parentId,typeData:'favorite',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});};
    if(!data.links.some(item=>item.typeData==='favorite'&&item.comicUniqueKey===comicUniqueKey&&item.deletedAt===null))add(null);
    add(targetId);this.write(data);
  }
  /** 下载复制只增加目录引用；旧下载没有显式根链接时先补齐。 */
  copyDownload(fromId:string|null,targetId:string|null,comicUniqueKey:string):void {
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const data=this.read();this.parent(data,'download',fromId);this.parent(data,'download',targetId);
    const active=data.links.filter(link=>link.typeData==='download'&&link.comicUniqueKey===comicUniqueKey&&link.deletedAt===null);
    if(!active.some(link=>link.folderSyncId===fromId)&&!(fromId===null&&active.length===0))throw new Error('来源目录中没有该下载');
    const now=this.time(),add=(parentId:string|null)=>{const uniqueKey=`${comicUniqueKey}|${parentId??''}|download`,existing=data.links.find(link=>link.uniqueKey===uniqueKey);
      if(existing){if(existing.deletedAt!==null)Object.assign(existing,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});return;}
      data.links.push({uniqueKey,comicUniqueKey,folderSyncId:parentId,typeData:'download',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});};
    if(!active.length)add(null);add(targetId);this.write(data);
  }
  /** 批量移动到多个目录时先建立全部目标引用，再移除来源引用。 */
  moveDownloadToTargets(fromId:string|null,targetIds:readonly (string|null)[],comicUniqueKey:string):void {
    if(!comicUniqueKey)throw new Error('漫画身份无效');
    const targets=[...new Set(targetIds)];if(!targets.length)throw new Error('请选择目标文件夹');
    const data=this.read();this.parent(data,'download',fromId);for(const target of targets)this.parent(data,'download',target);
    const active=data.links.filter(link=>link.typeData==='download'&&link.comicUniqueKey===comicUniqueKey&&link.deletedAt===null);
    const old=active.find(link=>link.folderSyncId===fromId);
    if(!old&&!(fromId===null&&!active.length))throw new Error('来源目录中没有该下载');
    if(!targets.some(target=>target!==fromId))return;
    const now=this.time();for(const target of targets){if(target===fromId)continue;const uniqueKey=`${comicUniqueKey}|${target??''}|download`,existing=data.links.find(link=>link.uniqueKey===uniqueKey);
      if(!existing)data.links.push({uniqueKey,comicUniqueKey,folderSyncId:target,typeData:'download',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
      else if(existing.deletedAt!==null)Object.assign(existing,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});
    }
    if(old)data.links=data.links.filter(link=>link!==old);this.write(data);
  }
  private commitChanges(data:ShelfData,expected:string|null,extra:BatchChange[]):void {
    validateFolderLinkForCommit(data.folders,data.links);
    const storage=this.storage as HistoryStorage & {commit?:(changes:readonly BatchChange[])=>void};
    if(!storage.commit)throw new Error('书架操作需要可恢复的批次存储');
    storage.commit([{key,expected,value:JSON.stringify({version:1,...data})},...extra]);
  }
  /** 章节索引与根目录下载链接一同提交，与源端下载事务保持一致。 */
  saveDownloadedRecord(record:OfflineComic,expectedRecord:string|null):void {
    const source=record.source.trim(),comicId=record.comicId;if(!source||!comicId.trim()||!record.chapters.length)throw new Error('下载记录无效');
    assertNoPendingDownloadCleanup(this.storage,{source,comicId});
    const expected=this.storage.getString(key)??null,data=this.read(),comicUniqueKey=`${source}:${comicId}`,uniqueKey=`${comicUniqueKey}||download`,existing=data.links.find(link=>link.uniqueKey===uniqueKey);
    const now=Date.parse(record.downloadedAt??record.updatedAt);if(!Number.isSafeInteger(now)||now<0)throw new Error('下载时间无效');
    if(!existing)data.links.push({uniqueKey,comicUniqueKey,folderSyncId:null,typeData:'download',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
    else if(existing.deletedAt!==null)Object.assign(existing,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(existing.versionVectorJson)});
    this.commitChanges(data,expected,[{key:`reader-download:v1:${JSON.stringify([source,comicId])}`,expected:expectedRecord,value:JSON.stringify(record)}]);
  }
  /** 最后一章的索引和所有下载链接共同进入可恢复批次。 */
  removeLastDownloadRecord(source:string,comicId:string,chapterId:string):void {
    const expected=this.storage.getString(key)??null,data=this.read(),recordKey=`reader-download:v1:${JSON.stringify([source.trim(),comicId])}`,raw=this.storage.getString(recordKey);
    if(!raw)throw new Error('下载记录已变化');
    let record:unknown;try{record=JSON.parse(raw);}catch{throw new Error('下载记录损坏');}
    if(!record||typeof record!=='object'||Array.isArray(record))throw new Error('下载记录损坏');
    const value=record as Record<string,unknown>,chapters=value.chapters;
    if(value.source!==source.trim()||value.comicId!==comicId||!Array.isArray(chapters))throw new Error('下载章节已变化');
    const valid=chapters.map(readOfflineChapter).filter((chapter):chapter is OfflineChapter=>chapter!==null);
    if(valid.length!==1||valid[0].chapter.id!==chapterId)throw new Error('下载章节已变化');
    const comicUniqueKey=`${source.trim()}:${comicId}`;data.links=data.links.filter(link=>link.typeData!=='download'||link.comicUniqueKey!==comicUniqueKey);
    this.commitChanges(data,expected,[{key:recordKey,expected:raw,value:''},downloadCleanupChange(this.storage,{source,comicId}),comicImportGuardChange(this.storage,{source,comicId})]);
  }
  /** 先规划并锁定快照；调用方须在提交前协调相关下载任务。 */
  prepareDownloadDeletion(items:readonly OfflineComic[],selection:DownloadDeleteSelection):{orphanComics:{source:string;comicId:string}[];commit:()=>void} {
    const expected=this.storage.getString(key)??null,data=this.read(),plan=planDownloadShelfDeletion(data.folders,data.links,items,selection),now=this.time();
    const folders=new Set(plan.folderIds),links=new Set(plan.linkKeys);
    for(const folder of data.folders)if(folder.typeData==='download'&&folders.has(folder.syncId)&&folder.deletedAt===null)Object.assign(folder,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(folder.versionVectorJson)});
    data.links=data.links.filter(link=>!links.has(link.uniqueKey));
    const changes:BatchChange[]=plan.orphanComics.flatMap(item=>{const recordKey=`reader-download:v1:${JSON.stringify([item.source.trim(),item.comicId])}`,raw=this.storage.getString(recordKey);if(!raw)throw new Error('下载记录已变化');return [{key:recordKey,expected:raw,value:''},downloadCleanupChange(this.storage,item),comicImportGuardChange(this.storage,item)];});
    return {orphanComics:plan.orphanComics,commit:()=>this.commitChanges(data,expected,changes)};
  }
  private favoriteTombstones(uniqueKeys:Set<string>,now:number,source?:string):BatchChange[] {
    if(!uniqueKeys.size)return [];
    if(!this.storage.getAllKeys)throw new Error('无法列举收藏');
    const changes:BatchChange[]=[];
    for(const storageKey of this.storage.getAllKeys()){
      if(!storageKey.startsWith('reader-favorite:v1:'))continue;
      const raw=this.storage.getString(storageKey);if(raw===undefined)throw new Error('收藏记录已变化');
      let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('收藏记录损坏');}
      if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('收藏记录损坏');
      const record=value as Record<string,unknown>;
      if(typeof record.source!=='string'||typeof record.comicId!=='string')throw new Error('收藏记录身份损坏');
      if(source!==undefined&&record.source!==source)continue;
      if(uniqueKeys.has(`${record.source.trim()}:${record.comicId}`)&&record.deleted!==true)changes.push({key:storageKey,expected:raw,value:JSON.stringify({...record,deleted:true,updatedAt:new Date(now).toISOString()})});
    }
    return changes;
  }
  /** 一次提交收藏本体和所选目录，保持已有收藏时间与同步墓碑。 */
  setFavoriteFolders(input:Omit<FavoriteComic,'createdAt'|'updatedAt'|'deleted'>,targetIds:readonly (string|null)[]):boolean {
    const source=input.source.trim(),comicId=input.comicId,targets=[...new Set(targetIds)];
    if(!source||!comicId.trim())throw new Error('收藏身份无效');
    if(!targets.length)throw new Error('请选择收藏夹');
    const expected=this.storage.getString(key)??null,data=this.read();for(const target of targets)this.parent(data,'favorite',target);
    const recordKey=`reader-favorite:v1:${JSON.stringify([source,comicId])}`,raw=this.storage.getString(recordKey)??null;
    let previous:FavoriteComic|null=null;
    if(raw){try{previous=JSON.parse(raw) as FavoriteComic;}catch{throw new Error('收藏记录损坏');}
      if(!previous||previous.source!==source||previous.comicId!==comicId||typeof previous.title!=='string'||typeof previous.createdAt!=='string'||typeof previous.updatedAt!=='string')throw new Error('收藏记录损坏');}
    const now=this.time(),uniqueKey=`${source}:${comicId}`,timestamp=new Date(now).toISOString(),wasNew=!previous||previous.deleted===true;
    for(const target of targets){const linkKey=`${uniqueKey}|${target??''}|favorite`,link=data.links.find(item=>item.uniqueKey===linkKey);
      if(!link)data.links.push({uniqueKey:linkKey,comicUniqueKey:uniqueKey,folderSyncId:target,typeData:'favorite',versionVectorJson:JSON.stringify({[this.deviceId]:1}),deletedAt:null,createdAt:now,updatedAt:now});
      else if(link.deletedAt!==null)Object.assign(link,{deletedAt:null,createdAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    }
    for(const link of data.links)if(link.typeData==='favorite'&&link.comicUniqueKey===uniqueKey&&link.deletedAt===null&&!targets.includes(link.folderSyncId))Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    const record:FavoriteComic=wasNew?{...input,source,createdAt:previous?.createdAt??timestamp,updatedAt:timestamp,deleted:false}:previous!;
    this.commitChanges(data,expected,wasNew?[{key:recordKey,expected:raw,value:JSON.stringify(record)}]:[]);
    return wasNew;
  }
  /** 取消收藏时同时清理全部活动链接与收藏本体。 */
  /** Source deletion shares one folder snapshot and one sync batch across all affected links. */
  removeSourceFavorites(source:string,comicIds:readonly string[]):void {
    const ids=new Set(comicIds.map(comicId=>source+':'+comicId));
    if(!ids.size)return;
    const expected=this.storage.getString(key)??null,data=this.read(),now=this.time();
    for(const link of data.links)if(link.typeData==='favorite'&&ids.has(link.comicUniqueKey)&&link.deletedAt===null)Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    this.commitChanges(data,expected,this.favoriteTombstones(ids,now,source));
  }
  removeFavorite(source:string,comicId:string):void {
    const uniqueKey=`${source.trim()}:${comicId}`,expected=this.storage.getString(key)??null,data=this.read(),now=this.time();
    for(const link of data.links)if(link.typeData==='favorite'&&link.comicUniqueKey===uniqueKey&&link.deletedAt===null)Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    this.commitChanges(data,expected,this.favoriteTombstones(new Set([uniqueKey]),now));
  }
  /** 从当前目录移除；只有最后一条链接被移除时才删除收藏本体。 */
  removeFavoriteLink(folderId:string|null,source:string,comicId:string):void {
    const uniqueKey=`${source.trim()}:${comicId}`,expected=this.storage.getString(key)??null,data=this.read();
    this.parent(data,'favorite',folderId);
    const active=data.links.filter(item=>item.typeData==='favorite'&&item.comicUniqueKey===uniqueKey&&item.deletedAt===null);
    const link=active.find(item=>item.folderSyncId===folderId);
    // 旧收藏没有显式链接时，根目录代表唯一位置。
    if(!link&&(folderId!==null||active.length>0))return;
    const now=this.time();if(link)Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});
    const last=!data.links.some(item=>item.typeData==='favorite'&&item.comicUniqueKey===uniqueKey&&item.deletedAt===null);
    this.commitChanges(data,expected,last?this.favoriteTombstones(new Set([uniqueKey]),now):[]);
  }
  /** 删除收藏夹子树，并仅取消不再有任何活动链接的收藏。 */
  deleteFavoriteFolder(id:string):void {
    const expected=this.storage.getString(key)??null,data=this.read(),root=data.folders.find(item=>item.syncId===id&&item.typeData==='favorite'&&item.deletedAt===null);if(!root)return;
    const ids=new Set([id]);let changed:boolean;
    do{changed=false;for(const folder of data.folders)if(folder.typeData==='favorite'&&folder.parentSyncId&&ids.has(folder.parentSyncId)&&!ids.has(folder.syncId)){ids.add(folder.syncId);changed=true;}}while(changed);
    const now=this.time(),affected=new Set<string>();
    for(const folder of data.folders)if(ids.has(folder.syncId)&&folder.deletedAt===null)Object.assign(folder,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(folder.versionVectorJson)});
    for(const link of data.links)if(link.typeData==='favorite'&&link.deletedAt===null&&link.folderSyncId&&ids.has(link.folderSyncId)){affected.add(link.comicUniqueKey);Object.assign(link,{deletedAt:now,updatedAt:now,versionVectorJson:this.bump(link.versionVectorJson)});}
    for(const link of data.links)if(link.typeData==='favorite'&&link.deletedAt===null)affected.delete(link.comicUniqueKey);
    this.commitChanges(data,expected,this.favoriteTombstones(affected,now));
  }
}
