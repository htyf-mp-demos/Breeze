import {Buffer} from 'buffer';
import type {BatchStorage} from './recoverableBatch';
import type {ReadSyncRemote} from './previewComicSync';
import type {WriteSyncRemote} from './publishComicSnapshot';
import {sortRemoteComicFiles} from './remoteComicFiles';

const key='reader:sync:pending-publish:v1';
const canonical=(path:string)=>path.replace(/\\/g,'/').replace(/^\/+/, '');
type Pending={version:1;scope:string;path:string;md5:string;previousMd5:string;previousFiles:string[]};
const equal=(a:string[],b:string[])=>a.length===b.length&&a.every((value,index)=>value===b[index]);
const paths=(items:readonly string[])=>sortRemoteComicFiles(items).map(canonical).sort();

/** scope 必须稳定且唯一标识远端存储位置，不应包含凭据。 */
export function recordComicPublish(storage:BatchStorage,pending:Omit<Pending,'version'>):void {
 if(!pending.scope.trim()||storage.getString(key))throw new Error('存在未恢复的同步上传记录');
 storage.set(key,JSON.stringify({version:1,...pending,previousFiles:paths(pending.previousFiles)}));
}

export function clearComicPublish(storage:BatchStorage):void {storage.set(key,'');}
export function hasPendingComicPublish(storage:BatchStorage):boolean {return !!storage.getString(key);}

/** 只恢复能验证属于本机、且远端基线未变化的中断上传。 */
export async function recoverComicPublish(storage:BatchStorage,scope:string,remote:ReadSyncRemote&WriteSyncRemote,checksum:(bytes:Uint8Array)=>string):Promise<void>{
 const raw=storage.getString(key);if(!raw)return;
 let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('同步上传恢复记录损坏');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('同步上传恢复记录损坏');
 const data=value as Partial<Pending>;
 if(data.version!==1||typeof data.scope!=='string'||!data.scope||typeof data.path!=='string'||!/^\/Breeze_v1\/comic_\d+\.bin$/.test(data.path)||typeof data.md5!=='string'||!/^[0-9a-f]{32}$/.test(data.md5)||typeof data.previousMd5!=='string'||!(data.previousMd5===''||/^[0-9a-f]{32}$/.test(data.previousMd5))||!Array.isArray(data.previousFiles)||data.previousFiles.some(item=>typeof item!=='string'))throw new Error('同步上传恢复记录损坏');
 if(data.scope!==scope)throw new Error('存在其他远端的未完成同步，请先恢复原远端');
 const previous=paths(data.previousFiles),target=canonical(data.path);
 if(previous.includes(target)||!equal(previous,data.previousFiles))throw new Error('同步上传恢复记录损坏');
 const observed=paths(await remote.listFiles()),md5=await remote.readMd5();
 if(md5===data.previousMd5&&equal(observed,previous)){clearComicPublish(storage);return;}
 if(md5===data.md5){if(!observed.includes(target)||checksum(await remote.readFile(data.path))!==data.md5)throw new Error('已上传的同步快照无法验证');clearComicPublish(storage);return;}
 if(md5!==data.previousMd5)throw new Error('恢复上传时远端同步数据已变化');
 if(!equal(observed,[...previous,target].sort())||checksum(await remote.readFile(data.path))!==data.md5)throw new Error('恢复上传时远端同步数据已变化');
 // 再次检查，缩小读取快照和写入校验值之间的竞态；远端仍缺少原子条件写入。
 if(await remote.readMd5()!==md5||!equal(paths(await remote.listFiles()),observed))throw new Error('恢复上传时远端同步数据已变化');
 await remote.uploadFile('/Breeze_v1/comic.md5',Buffer.from(data.md5,'utf8'),'text/plain; charset=utf-8');
 clearComicPublish(storage);
}
