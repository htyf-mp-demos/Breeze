/** 源端同步根目录下的漫画快照筛选；不执行上传或删除。 */
const root='Breeze_v1';
function timestamp(path:string):bigint|null {
  const name=path.replace(/\\/g,'/').split('/').filter(Boolean).at(-1)??'';
  const match=/^comic_(\d+)\.bin$/.exec(name);
  if(!match)return null;
  const value=BigInt(match[1]);
  // Dart int.tryParse 在原生端拒绝超出有符号 64 位的值。
  return value<=9223372036854775807n?value:-1n;
}
function inRoot(path:string):boolean {
  const normalized=path.replace(/\\/g,'/').trim().replace(/^\/+/, '');
  return normalized===root||normalized.startsWith(`${root}/`);
}
export function sortRemoteComicFiles(paths:readonly string[]):string[] {
  return paths.filter(path=>inRoot(path)&&timestamp(path)!==null).sort((a,b)=>{
    const left=timestamp(a)!,right=timestamp(b)!;
    return left===right?(a===b?0:a>b?-1:1):left>right?-1:1;
  });
}

/** 从新到旧查找与远端 MD5 对应的文件，忽略损坏或下载失败的候选。 */
export async function selectRemoteComicFile(options:{paths:readonly string[];md5:string;download:(path:string)=>Promise<Uint8Array>;checksum:(bytes:Uint8Array)=>string}):Promise<{path:string;bytes:Uint8Array}|null> {
  if(!options.md5)return null;
  for(const path of sortRemoteComicFiles(options.paths)){
    try{const bytes=await options.download(path);if(options.checksum(bytes)===options.md5)return {path,bytes};}catch{/* 与源端一致，尝试更旧版本。 */}
  }
  return null;
}
