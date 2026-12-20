import {Buffer} from 'buffer';
import {sortRemoteComicFiles} from './remoteComicFiles';

export interface WriteSyncRemote {
  testConnection():Promise<void>;ensureRemoteReady():Promise<void>;uploadFile(path:string,bytes:Uint8Array,contentType?:string):Promise<void>;
  listFiles():Promise<string[]>;deleteFiles(paths:readonly string[]):Promise<void>;
}
/** 快照与校验值已经上传，只有旧快照清理失败。 */
export class ComicSnapshotCleanupError extends Error {
  constructor(readonly path:string,readonly md5:string,readonly originalError:unknown){super('同步数据已上传，但旧快照清理失败');this.name='ComicSnapshotCleanupError';}
}
const normal=(path:string)=>path.replace(/\\/g,'/').trim().replace(/^\/+/, '');

/** 对照源端保留最新三份快照和本次上传，其他漫画文件才可清理。 */
export function staleComicSnapshots(paths:readonly string[],keepPath:string):string[]{
  const files=sortRemoteComicFiles(paths),keep=new Set([normal(keepPath),...files.slice(0,3).map(normal)]);
  return files.filter(path=>!keep.has(normal(path)));
}

/** 仅负责源端文件提交顺序；调用方须先完成完整数据合并与兼容性校验。 */
export async function publishComicSnapshot(options:{remote:WriteSyncRemote;payload:Uint8Array;checksum:(bytes:Uint8Array)=>string;timestamp:number}):Promise<{path:string;md5:string}>{
  if(!Number.isSafeInteger(options.timestamp)||options.timestamp<0)throw new Error('同步文件时间无效');
  const md5=options.checksum(options.payload);if(!/^[0-9a-f]{32}$/.test(md5))throw new Error('同步文件校验值无效');
  const path=`/Breeze_v1/comic_${options.timestamp}.bin`;
  await options.remote.testConnection();await options.remote.ensureRemoteReady();
  await options.remote.uploadFile(path,options.payload);
  await options.remote.uploadFile('/Breeze_v1/comic.md5',Buffer.from(md5,'utf8'),'text/plain; charset=utf-8');
  try{const stale=staleComicSnapshots(await options.remote.listFiles(),path);if(stale.length)await options.remote.deleteFiles(stale);}
  catch(error){throw new ComicSnapshotCleanupError(path,md5,error);}
  return {path,md5};
}
