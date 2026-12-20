/** 下载已取得图片，但临时缓存写入失败；调用方可直接提交已取得的字节。 */
export class DownloadCacheWriteError extends Error {
  constructor(readonly bytes:Uint8Array,readonly cacheError:unknown){super('下载图片缓存写入失败');this.name='DownloadCacheWriteError';}
}

/** 下载复用缓存时，读取或提交失败可清除规范缓存并重新查找旧文件或请求网络。 */
export async function readDownloadImage(options:{load:(skipLegacy:boolean)=>Promise<string>;read:(path:string)=>Promise<Uint8Array>;commit?:(bytes:Uint8Array)=>Promise<void>;removeCache:(path:string)=>Promise<boolean>;isLegacy?:(path:string)=>boolean;isCache?:(path:string)=>boolean;fallback?:()=>Promise<{path:string;bytes:Uint8Array}>;signal?:AbortSignal}):Promise<{path:string;bytes:Uint8Array}|null>{
  let retriedCache=false,skipLegacy=false;
  for(;;){
    if(options.signal?.aborted)throw new Error('下载已取消');
    let path:string;
    try{path=await options.load(skipLegacy);}
    catch(error){
      if(options.signal?.aborted||!(error instanceof DownloadCacheWriteError)||!options.commit)throw error;
      await options.commit(error.bytes);
      return {path:'',bytes:error.bytes};
    }
    if(path==='404')return null;
    try{
      const bytes=await options.read(path);
      if(options.signal?.aborted)throw new Error('下载已取消');
      await options.commit?.(bytes);
      return {path,bytes};
    }
    catch(error){
      if(options.signal?.aborted)throw error;
      let removed=false;
      if(!retriedCache){try{removed=await options.removeCache(path);}catch{/* 保留原始读取错误。 */}}
      if(removed){retriedCache=true;continue;}
      if(options.isCache?.(path)&&options.fallback)return options.fallback();
      if(!skipLegacy&&options.isLegacy?.(path)){skipLegacy=true;continue;}
      throw error;
    }
  }
}

/** 无法删除规范缓存时，依次尝试旧文件和直接网络下载。 */
export async function recoverDownloadWithoutCache(options:{legacy:()=>Promise<string|null>;read:(path:string)=>Promise<Uint8Array>;fetch:()=>Promise<Uint8Array>;commit:(bytes:Uint8Array)=>Promise<void>;signal?:AbortSignal}):Promise<{path:string;bytes:Uint8Array}>{
  const legacy=await options.legacy();
  if(options.signal?.aborted)throw new Error('下载已取消');
  if(legacy){
    try{const bytes=await options.read(legacy);if(options.signal?.aborted)throw new Error('下载已取消');await options.commit(bytes);return {path:legacy,bytes};}
    catch(error){if(options.signal?.aborted)throw error;}
  }
  const bytes=await options.fetch();
  if(options.signal?.aborted)throw new Error('下载已取消');
  await options.commit(bytes);
  return {path:'',bytes};
}
