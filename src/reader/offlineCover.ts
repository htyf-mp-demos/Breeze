import type {OfflineComicMetadata} from './offlineLibrary';

/** 首次下载时保存封面；缺失或下载失败时清空离线封面引用。 */
export async function prepareOfflineCover(metadata:OfflineComicMetadata|undefined,download:(input:{url:string;path:string})=>Promise<void>,signal?:AbortSignal):Promise<OfflineComicMetadata|undefined>{
  if(!metadata)return undefined;
  const cover=metadata.cover,rawExtern=cover.extern,extern=rawExtern&&typeof rawExtern==='object'&&!Array.isArray(rawExtern)?{...rawExtern as Record<string,unknown>}:{};
  const url=String(cover.url??''),ownPath=String(cover.path??''),path=ownPath.trim()?ownPath:String(extern.path??'');
  let available=false;
  if(url.trim()&&path.trim()){
    try{await download({url,path});available=true;}catch(error){if(signal?.aborted)throw error;}
  }
  if(signal?.aborted)throw new Error('下载已取消');
  return {...metadata,cover:available?{...cover,path}:{...cover,url:'',path:'',extern:{...extern,path:''}}};
}
