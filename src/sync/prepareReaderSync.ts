import {snapshotExpandedReaderSync,planExpandedReaderSync,type ExpandedSyncSnapshot} from './planExpandedReaderSync';
import {materializeReaderPayload} from './materializeReaderPayload';
import {previewComicSync,type ReadSyncRemote,type SyncPreview} from './previewComicSync';
import {sortRemoteComicFiles} from './remoteComicFiles';
import type {BatchChange,BatchStorage} from './recoverableBatch';
import type {AesCtrDecrypt} from './decodeComicPayload';

export type ReaderSyncClock={deviceId:string;mergeNow:number;conflictNow:number;linkNow:number;folderNow:number;newSyncId:()=>string};
export interface PreparedReaderSync {snapshot:ExpandedSyncSnapshot;changes:BatchChange[];payload:ReturnType<typeof materializeReaderPayload>;remotePath:string|null;remoteMd5:string;remoteFiles:string[]}

/**
 * 在隔离阶段规划一次合并；不写本地，也不上传或删除远端文件。
 * 返回结果不能直接发布：提交前仍须重新验证远端与本地快照，且两端操作需要协调。
 */
export async function prepareReaderSync(options:{storage:BatchStorage;remote:ReadSyncRemote;decrypt:AesCtrDecrypt;checksum:(bytes:Uint8Array)=>string;clock:ReaderSyncClock}):Promise<PreparedReaderSync>{
 const snapshot=snapshotExpandedReaderSync(options.storage);
 // 同一轮规划只读取一次清单和校验值，避免内部重复请求得到不同版本。
 const paths=await options.remote.listFiles(),md5=await options.remote.readMd5();
 const hasFiles=sortRemoteComicFiles(paths).length>0;
 let preview:SyncPreview;
 if(!md5&&!hasFiles){
  preview={path:'',histories:[],favorites:[],readPreferences:[],raw:{version:'v1',histories:[],favorites:[],follows:[],folders:[],links:[],readPreferences:[]}};
 }else{
  if(!md5||!hasFiles)throw new Error('远端同步文件或校验值不完整，请先修复远端数据');
  const remote:ReadSyncRemote={listFiles:async()=>paths,readMd5:async()=>md5,readFile:path=>options.remote.readFile(path)};
  const result=await previewComicSync(remote,options.decrypt,options.checksum);
  if(!result)throw new Error('远端同步文件无法通过校验，请重试或修复远端数据');
  preview=result;
 }
 const changes=planExpandedReaderSync(snapshot,preview,options.clock);
 return {snapshot,changes,payload:materializeReaderPayload(snapshot,changes),remotePath:preview.path||null,remoteMd5:md5,remoteFiles:sortRemoteComicFiles(paths)};
}

/** 提交前复核远端；不替代服务端条件写入，也不能避免检查之后的并发更改。 */
export async function assertReaderSyncRemoteUnchanged(remote:ReadSyncRemote,prepared:PreparedReaderSync):Promise<void>{
 const paths=sortRemoteComicFiles(await remote.listFiles()),md5=await remote.readMd5();
 if(md5!==prepared.remoteMd5||paths.length!==prepared.remoteFiles.length||paths.some((path,index)=>path!==prepared.remoteFiles[index]))throw new Error('远端同步数据已变化，请重新合并');
}
