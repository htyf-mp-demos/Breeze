/** 只处理规范缓存；文件已被其他请求清理时同样允许调用方重新加载。 */
export async function removeCanonicalCache(expectedPath:string|undefined,path:string,remove:(path:string)=>Promise<boolean>):Promise<boolean>{
 if(!expectedPath||expectedPath!==path)return false;
 await remove(path);
 return true;
}
