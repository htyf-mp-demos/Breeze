import type {OnlineChapter} from './chapterAdapter';
import type {ReadPlugin,ReadSnapshot} from './readSnapshot';

const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const string=(value:unknown)=>value==null?'':String(value);

/** 对应源下载记录的图片名与缺失 ID 回退。 */
export function downloadedImageIdentity(rawId:string,rawName:string,path:string,chapterId:string):{id:string;name:string} {
  const trimmedName=rawName.trim(),trimmedPath=path.trim();
  const basename=trimmedPath.split('/').at(-1)||'';
  const name=trimmedName||basename||'asset.bin';
  const candidate=path||rawName,base=(candidate.split(/[\\/]/).at(-1)||'').trim(),dot=base.lastIndexOf('.');
  const fallback=(dot>=0?base.slice(0,dot):base).replace(/[^a-zA-Z0-9_.-]/g,'_');
  return {id:rawId||fallback||chapterId,name};
}

/** 下载使用源端 getChapter 协议；逻辑 ID、请求 ID 和图片解码 ID 各自保留。 */
export async function fetchDownloadChapter(plugin:ReadPlugin,input:{comicId:string;chapter:OnlineChapter;hashChapterId:(id:string)=>string}):Promise<{snapshot:ReadSnapshot;downloadChapterId:string}> {
  const chapter=input.chapter,requestId=chapter.requestId?.trim()||chapter.id;
  const raw=await plugin.call('getChapter',[{comicId:input.comicId,chapterId:requestId,extern:{...chapter.extern,chapterId:requestId}}]);
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('插件返回格式错误');
  const root=object(raw),data=object(root.data),body=object(Object.keys(data).length?data.chapter:root.chapter);
  const pages=Array.isArray(body.pages)&&body.pages.length?body.pages:Array.isArray(body.docs)?body.docs:[];
  const storageChapterId=chapter.storageId?.trim()||input.hashChapterId(chapter.id.trim());
  const downloadChapterId=string(body.id??body.epId);
  const docs=pages.map(item=>{const page=object(item),path=string(page.path),identity=downloadedImageIdentity(string(page.id),string(page.name??page.originalName),path,downloadChapterId);return {id:identity.id,originalName:identity.name,path,fileServer:string(page.url??page.fileServer),storageChapterId,extern:object(page.extern)};});
  return {downloadChapterId,snapshot:{epId:chapter.id,epName:chapter.name.trim()?chapter.name:string(body.name??body.epName),epPages:String(docs.length),length:docs.length,docs}};
}
