import {htyfAssetFiles} from '../storage/htyfAssetFiles';
import {htyfDownloadAssetCandidates} from './htyfAssetPaths';
import type {AssetPathsInput} from './assetPaths';
import {removeCanonicalCache} from './removeCanonicalCache';

type AssetIdentity = Omit<AssetPathsInput, 'root' | 'encode'>;

/** 查找下载或缓存图片；根目录由 HTYF 宿主提供，不能访问源应用沙盒。 */
export async function findHtyfAsset(identity: AssetIdentity, roots: {download: string; cache: string}, forDownload=false, skipLegacy=false) {
  const downloads = htyfDownloadAssetCandidates({...identity, root: roots.download});
  const cache = htyfDownloadAssetCandidates({...identity, root: roots.cache});
  if (!downloads.length || !cache.length) return null;
  return forDownload?htyfAssetFiles.findForDownload(downloads,cache[0].path,skipLegacy):htyfAssetFiles.find(downloads, cache[0].path);
}

/** 原子提交并标记是否由本次写入创建，供取消任务安全清理。 */
export async function writeTrackedHtyfAsset(identity: AssetIdentity, root: string, bytes: Uint8Array, taskId = '', checkpoint?:{beforeCreate:(path:string)=>void;undoCreate:(path:string)=>void}): Promise<{path:string;created:boolean}> {
  const candidates=htyfDownloadAssetCandidates({...identity,root});
  if(!candidates.length)throw new Error('图片 path 不能为空');
  const path=candidates[0].path,created=await htyfAssetFiles.write(path,bytes,taskId,checkpoint?{beforeCreate:()=>checkpoint.beforeCreate(path),undoCreate:()=>checkpoint.undoCreate(path)}:undefined);
  return {path,created};
}

/** 提交图片到规范下载或缓存位置；调用方负责选择存储目录及处理解码。 */
export async function writeHtyfAsset(identity: AssetIdentity, root: string, bytes: Uint8Array, taskId = ''): Promise<string> {
  const candidates = htyfDownloadAssetCandidates({...identity, root});
  if (!candidates.length) throw new Error('图片 path 不能为空');
  await htyfAssetFiles.write(candidates[0].path, bytes, taskId);
  return candidates[0].path;
}

/** 只允许删除该图片的规范缓存，绝不把下载文件作为损坏缓存删除。 */
export async function removeHtyfCache(identity: AssetIdentity, cacheRoot: string, path: string,expectedVersion?:number):Promise<boolean> {
  const cache=htyfDownloadAssetCandidates({...identity,root:cacheRoot})[0];
  return removeCanonicalCache(cache?.path,path,value=>htyfAssetFiles.remove(value,expectedVersion));
}
