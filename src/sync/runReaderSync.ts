import {Buffer} from 'buffer';
import {encodeComicPayload,type AesCtrEncrypt} from './encodeComicPayload';
import type {AesCtrDecrypt} from './decodeComicPayload';
import {commitExpandedReaderSync,snapshotExpandedReaderSync} from './planExpandedReaderSync';
import {assertReaderSyncRemoteUnchanged,prepareReaderSync,type ReaderSyncClock} from './prepareReaderSync';
import {ComicSnapshotCleanupError,publishComicSnapshot,type WriteSyncRemote} from './publishComicSnapshot';
import {RecoverableBatchStorage} from './recoverableBatch';
import type {ReadSyncRemote} from './previewComicSync';
import {clearComicPublish,hasPendingComicPublish,recordComicPublish,recoverComicPublish} from './recoverComicPublish';
import {sortRemoteComicFiles} from './remoteComicFiles';
import {materializeReaderPayload} from './materializeReaderPayload';

/** 本地合并已持久化后，远端提交失败，调用方必须显示错误并允许重新同步。 */
export class ReaderSyncPublishError extends Error {
  readonly localApplied=true;
  constructor(readonly originalError:unknown){super('本地合并已保存，但上传同步数据失败；请重新同步');this.name='ReaderSyncPublishError';}
}

// 同一应用存储可能被不同页面或协调器实例共享；锁必须跨实例生效。
const activeStores=new WeakSet<object>();

/**
 * 同步协调器：先完整准备与校验，再提交本地，最后按需上传。
 * WebDAV 无条件写入不能保证远端检查与上传之间的原子性。
 */
export class ReaderSyncRunner {
  private running=false;
  /** 手动上传以本机数据覆盖远端，不合并云端。 */
  async upload(options:{storage:RecoverableBatchStorage;remote:ReadSyncRemote&WriteSyncRemote;remoteScope:string;encrypt:AesCtrEncrypt;checksum:(bytes:Uint8Array)=>string;timestamp:number}):Promise<{path:string;md5:string}>{
    const identity=options.storage.syncLockIdentity;
    if(this.running||activeStores.has(identity))throw new Error('阅读同步正在进行');
    this.running=true;activeStores.add(identity);
    try{
      if(!Number.isSafeInteger(options.timestamp)||options.timestamp<0)throw new Error('同步文件时间无效');
      if(!options.remoteScope.trim())throw new Error('同步远端标识无效');
      await options.remote.testConnection();await options.remote.ensureRemoteReady();
      await recoverComicPublish(options.storage,options.remoteScope,options.remote,options.checksum);
      const snapshot=snapshotExpandedReaderSync(options.storage);
      const remoteFiles=sortRemoteComicFiles(await options.remote.listFiles()),remoteMd5=await options.remote.readMd5();
      if(remoteMd5&&!/^[0-9a-f]{32}$/.test(remoteMd5))throw new Error('远端同步校验值无效，请先修复远端数据');
      const path=`/Breeze_v1/comic_${options.timestamp}.bin`;
      if(remoteFiles.some(item=>item.replace(/\\/g,'/').replace(/^\/+/, '')===path.slice(1)))throw new Error('同步文件时间冲突，请重新同步');
      const payload=materializeReaderPayload(snapshot,[]);
      const bytes=encodeComicPayload(Buffer.from(JSON.stringify(payload),'utf8'),options.encrypt);
      const md5=options.checksum(bytes);if(!/^[0-9a-f]{32}$/.test(md5))throw new Error('同步文件校验值无效');
      await assertReaderSyncRemoteUnchanged(options.remote,{snapshot,changes:[],payload,remotePath:null,remoteMd5,remoteFiles});
      // 复核本地快照，但不修改本地记录。
      commitExpandedReaderSync(options.storage,snapshot,[]);
      recordComicPublish(options.storage,{scope:options.remoteScope,path,md5,previousMd5:remoteMd5,previousFiles:remoteFiles});
      try{const result=await publishComicSnapshot({remote:options.remote,payload:bytes,checksum:()=>md5,timestamp:options.timestamp});clearComicPublish(options.storage);return result;}
      catch(error){if(error instanceof ComicSnapshotCleanupError)clearComicPublish(options.storage);throw error;}
    }finally{this.running=false;activeStores.delete(identity);}
  }
  /** 手动下载只合并已通过校验的远端快照，不上传或删除远端漫画数据。 */
  async download(options:{storage:RecoverableBatchStorage;remote:ReadSyncRemote&Pick<WriteSyncRemote,'testConnection'|'ensureRemoteReady'>;decrypt:AesCtrDecrypt;checksum:(bytes:Uint8Array)=>string;clock:ReaderSyncClock}):Promise<boolean>{
    const identity=options.storage.syncLockIdentity;
    if(this.running||activeStores.has(identity))throw new Error('阅读同步正在进行');
    this.running=true;activeStores.add(identity);
    try{
      if(hasPendingComicPublish(options.storage))throw new Error('存在未完成的同步上传，请先恢复同步');
      await options.remote.testConnection();await options.remote.ensureRemoteReady();
      const prepared=await prepareReaderSync(options);
      if(!prepared.remotePath)return false;
      await assertReaderSyncRemoteUnchanged(options.remote,prepared);
      commitExpandedReaderSync(options.storage,prepared.snapshot,prepared.changes);
      return true;
    }finally{this.running=false;activeStores.delete(identity);}
  }
  async run(options:{storage:RecoverableBatchStorage;remote:ReadSyncRemote&WriteSyncRemote;remoteScope:string;decrypt:AesCtrDecrypt;encrypt:AesCtrEncrypt;checksum:(bytes:Uint8Array)=>string;clock:ReaderSyncClock;timestamp:number}):Promise<{path:string;md5:string}> {
    const identity=options.storage.syncLockIdentity;
    if(this.running||activeStores.has(identity))throw new Error('阅读同步正在进行');
    this.running=true;activeStores.add(identity);
    try {
      if(!Number.isSafeInteger(options.timestamp)||options.timestamp<0)throw new Error('同步文件时间无效');
      if(!options.remoteScope.trim())throw new Error('同步远端标识无效');
      await options.remote.testConnection();await options.remote.ensureRemoteReady();
      await recoverComicPublish(options.storage,options.remoteScope,options.remote,options.checksum);
      const prepared=await prepareReaderSync(options);
      const target=`Breeze_v1/comic_${options.timestamp}.bin`;
      const bytes=encodeComicPayload(Buffer.from(JSON.stringify(prepared.payload),'utf8'),options.encrypt);
      const md5=options.checksum(bytes);if(!/^[0-9a-f]{32}$/.test(md5))throw new Error('同步文件校验值无效');
      const unchanged=!!prepared.remotePath&&md5===prepared.remoteMd5;
      if(!unchanged&&prepared.remoteFiles.some(path=>path.replace(/\\/g,'/').replace(/^\/+/, '')===target))throw new Error('同步文件时间冲突，请重新同步');
      await assertReaderSyncRemoteUnchanged(options.remote,prepared);
      // commit 同时复核本地快照和键集合，发生变化时不会写入任何合并结果。
      commitExpandedReaderSync(options.storage,prepared.snapshot,prepared.changes);
      if(unchanged)return {path:prepared.remotePath!,md5};
      try{
        recordComicPublish(options.storage,{scope:options.remoteScope,path:`/${target}`,md5,previousMd5:prepared.remoteMd5,previousFiles:prepared.remoteFiles});
        const result=await publishComicSnapshot({remote:options.remote,payload:bytes,checksum:()=>md5,timestamp:options.timestamp});
        clearComicPublish(options.storage);return result;
      }catch(error){if(error instanceof ComicSnapshotCleanupError){clearComicPublish(options.storage);throw error;}throw new ReaderSyncPublishError(error);}
    } finally {this.running=false;activeStores.delete(identity);}
  }
}
