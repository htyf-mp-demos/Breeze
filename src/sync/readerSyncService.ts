import type {AesCtrEncrypt} from './encodeComicPayload';
import type {AesCtrDecrypt} from './decodeComicPayload';
import type {BatchStorage,RecoverableBatchStorage} from './recoverableBatch';
import type {ReadSyncRemote} from './previewComicSync';
import type {WriteSyncRemote} from './publishComicSnapshot';
import {ComicSnapshotCleanupError} from './publishComicSnapshot';
import {readerSyncDeviceId} from './readerSyncDevice';
import {readerSyncScope,type ReaderSyncDestination} from './readerSyncScope';
import {ReaderSyncRunner,ReaderSyncPublishError} from './runReaderSync';
import {notifyReaderSync} from './readerSyncEvents';

type Remote=ReadSyncRemote&WriteSyncRemote;
export interface ReaderSyncServiceDependencies {
 storage:RecoverableBatchStorage;
 remote:(destination:ReaderSyncDestination)=>Remote;
 encrypt:AesCtrEncrypt;decrypt:AesCtrDecrypt;
 checksum:(bytes:Uint8Array)=>string;sha256:(text:string)=>string;
 now:()=>number;randomId:()=>string;
}

/** 组合存储与远端适配；调用方负责配置、用户确认及同步后刷新界面。 */
export class ReaderSyncService {
 private readonly runner=new ReaderSyncRunner();
 constructor(private readonly deps:ReaderSyncServiceDependencies){}
 private clock(storage:BatchStorage){
  const now=this.deps.now();if(!Number.isSafeInteger(now)||now<0)throw new Error('同步时间无效');
  return {deviceId:readerSyncDeviceId(storage,this.deps.randomId),mergeNow:now,conflictNow:now,linkNow:now,folderNow:now,newSyncId:this.deps.randomId};
 }
 private connection(destination:ReaderSyncDestination){
  const remoteScope=readerSyncScope(destination,this.deps.sha256),remote=this.deps.remote(destination);
  return {remote,remoteScope};
 }
 async testConnection(destination:ReaderSyncDestination){const {remote}=this.connection(destination);await remote.testConnection();}
 async upload(destination:ReaderSyncDestination){
  const {remote,remoteScope}=this.connection(destination),timestamp=this.deps.now();
  return this.runner.upload({storage:this.deps.storage,remote,remoteScope,timestamp,encrypt:this.deps.encrypt,checksum:this.deps.checksum});
 }
 async download(destination:ReaderSyncDestination){
  const {remote}=this.connection(destination);
  const changed=await this.runner.download({storage:this.deps.storage,remote,decrypt:this.deps.decrypt,checksum:this.deps.checksum,clock:this.clock(this.deps.storage)});if(changed)notifyReaderSync();return changed;
 }
 async sync(destination:ReaderSyncDestination){
  const {remote,remoteScope}=this.connection(destination),clock=this.clock(this.deps.storage);
  try{const result=await this.runner.run({storage:this.deps.storage,remote,remoteScope,encrypt:this.deps.encrypt,decrypt:this.deps.decrypt,checksum:this.deps.checksum,clock,timestamp:clock.mergeNow});notifyReaderSync();return result;}
  catch(error){if(error instanceof ReaderSyncPublishError||error instanceof ComicSnapshotCleanupError)notifyReaderSync();throw error;}
 }
}
