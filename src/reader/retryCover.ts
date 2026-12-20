/** 解码失败时只清理规范缓存；下载文件不属于可清除缓存。 */
export async function retryCoverImage(uri:string,removeCache:((path:string)=>Promise<boolean>)|undefined,retry:()=>void):Promise<boolean>{
 if(uri){
  if(!removeCache)return false;
  const path=uri.startsWith('file://')?uri.slice(7):uri;
  if(!await removeCache(path))return false;
 }
 retry();return true;
}
