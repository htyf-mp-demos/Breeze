import {normalizePluginId} from '../plugin/unifiedComicPlugin';
import type {OfflineComicMetadata} from './offlineLibrary';
import type {OnlineChapter} from './chapterAdapter';
import type {ReadSnapshot} from './readSnapshot';

type Json=Record<string,unknown>;
export type ImportImage={archivePath:string;originalPath:string;storageChapterId:string};
export type ImportChapter={chapter:OnlineChapter;snapshot:ReadSnapshot;images:ImportImage[]};
export type ComicImportPlan={source:string;comicId:string;title:string;metadata:OfflineComicMetadata;cover?:{archivePath:string;originalPath:string};chapters:ImportChapter[]};
const obj=(v:unknown):Json=>v&&typeof v==='object'&&!Array.isArray(v)?v as Json:{};
const list=(v:unknown):Json[]=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(obj):[];
const str=(v:unknown)=>v==null?'':String(v);
const firstNonEmpty=(...values:unknown[])=>values.map(str).find(value=>value.trim())??'';
const chapters=(v:Json)=>list(obj(v.extern).downloadChapters);
const eps=(v:Json)=>list(v.eps);
const strong=(v:Json)=>[v.logicalKey,v.taskChapterId,v.requestId].map(str).map(x=>x.trim()).filter(Boolean);
/** 与源端一致，强身份优先，找不到时按下标回退。 */
function originalFor(items:Json[],target:Json,index:number):Json{
 const keys=strong(target);let match:Json|undefined;
 if(keys.length)match=items.find(item=>strong(item).some(key=>keys.includes(key)));
 else if(str(target.id).trim())match=items.find(item=>str(item.id).trim()===str(target.id).trim());
 return match??items[index]??{};
}
/** 仅接收 ZIP 内的相对路径，防止资源引用跳出解压目录。 */
function safePath(path:string):string{
 if(!path||path.startsWith('/')||path.includes('\\')||path.includes('\0')||/^[a-z]:/i.test(path))throw new Error('压缩包包含无效路径');
 const parts=path.split('/');if(parts.some(part=>!part||part==='.'||part==='..'))throw new Error('压缩包包含无效路径');return parts.join('/');
}
const imageFile=(name:string)=>/\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(name);
/** 允许元数据位于 ZIP 根目录或唯一的一级子目录。 */
export function resolveComicImportRoot(fileNames:readonly string[]):string{
 const files=new Set(fileNames.map(safePath));
 const valid=(prefix:string)=>files.has(`${prefix}processed_comic_info.json`)&&(files.has(`${prefix}original_comic_info.json`)||files.has(`${prefix}comic_info.json`));
 if(valid(''))return '';
 const candidates=[...new Set([...files].map(name=>name.split('/')[0]).filter(name=>valid(`${name}/`)))];
 if(!candidates.length)throw new Error('压缩包中没有漫画信息');
 if(candidates.length>1)throw new Error('压缩包中包含多个漫画目录');
 return `${candidates[0]}/`;
}
/** 将导出 JSON 和文件目录映射为离线章节；本函数不读取或写入文件。 */
export function planComicImport(originalValue:unknown,processedValue:unknown,fileNames:readonly string[],root=''):ComicImportPlan{
 const original=obj(originalValue),processed=obj(processedValue),extern=obj(original.extern),info=obj(original.comicInfo);
 if(str(extern.version)!=='v2')throw new Error('不支持的漫画导出版本');
 const source=normalizePluginId(str(extern.source)),comicId=str(info.id),title=str(info.title);
 if(!source)throw new Error('漫画缺少图源');if(!comicId.trim())throw new Error('漫画缺少 ID');
 const prefix=root?safePath(root.replace(/\/$/,''))+'/':'',files=new Set(fileNames.map(safePath));
 const relative=[...files].filter(path=>path.startsWith(prefix)).map(path=>path.slice(prefix.length));
 const dirs=[...new Set(relative.filter(path=>path.includes('/')).map(path=>path.split('/')[0]).filter(name=>name!=='__MACOSX'&&!name.startsWith('.')))].sort();
 const imagesIn=(dir:string)=>relative.filter(path=>{const parts=path.split('/');return dir?parts.length===2&&parts[0]===dir&&imageFile(parts[1]):parts.length===1&&imageFile(parts[0]);}).sort().map(path=>({name:path.split('/').at(-1),path:path.split('/').at(-1)}));
 const originalChapters=chapters(original);let prepared=chapters(processed);if(!prepared.length)prepared=originalChapters;
 if(!prepared.length)prepared=dirs.length?dirs.map((name,i)=>({name,order:i+1,storageChapterId:name,logicalKey:name})): [{name:'',order:1}];
 const processedEps=eps(processed),fallbackEps=processedEps.length?processedEps:eps(original);
 const result:ImportChapter[]=prepared.map((item,index)=>{
  const base=originalFor(originalChapters,item,index),ep=fallbackEps[index]??{};
  let chapterName=str(item.name),images=list(item.images),folder=chapterName;
  const empty=obj(base.extern).breezeEmpty===true&&list(base.images).length===0&&images.length===0;
  if(!images.length&&!empty){for(const candidate of [chapterName,str(ep.name),dirs[index]??''].filter(Boolean)){const found=imagesIn(candidate);if(found.length){chapterName=candidate;folder=candidate;images=found;break;}}if(!images.length&&prepared.length===1){images=imagesIn('');if(images.length)folder='';}}
  else if(processedEps[index]?.name!=null)folder=str(processedEps[index].name);
  const storage=firstNonEmpty(base.storageChapterId,base.id,base.logicalKey,base.taskChapterId,item.storageChapterId,item.id,item.logicalKey,item.taskChapterId,ep.storageChapterId,ep.id,ep.logicalKey,ep.requestId);
  if(!storage)throw new Error(`第 ${index+1} 章缺少章节标识`);
  const name=chapterName||str(ep.name)||`第 ${index+1} 章`,rawOrder=item.order??ep.order??index+1,order=Number(rawOrder),oldImages=list(base.images);
  // 导出器省略 downloadSkipped 图片，却按原下标生成 processed 元数据。
  // 数量恰好吻合时，可确定每个导出文件对应的是未跳过的原图。
  const availableImages=oldImages.filter(image=>obj(image.extern).downloadSkipped!==true);
  const sourceImages=availableImages.length<oldImages.length&&availableImages.length===images.length?availableImages:oldImages;
  const mapped:ImportImage[]=images.map((image,j)=>{const old=sourceImages[j]??{},originalPath=str(old.path??image.path),file=str(image.name??image.path);if(!originalPath||!file)throw new Error(`第 ${index+1} 章包含无效图片`);const rel=safePath(folder?`${folder}/${file}`:file),archivePath=prefix+rel;if(!files.has(archivePath))throw new Error(`缺少图片：${rel}`);return {archivePath,originalPath,storageChapterId:storage};});
  if(!mapped.length&&!empty)throw new Error(`第 ${index+1} 章没有图片`);
  // 导出器把下载章节的逻辑/请求身份写入 eps；旧 downloadChapters
  // 可能只有存储 ID，或包含空字符串字段，不能让它们遮住 eps 的身份。
  const logical=firstNonEmpty(base.logicalKey,item.logicalKey,ep.logicalKey,base.id,item.id,ep.id,base.taskChapterId,item.taskChapterId,ep.requestId,storage);
  const requestId=firstNonEmpty(base.taskChapterId,base.requestId,item.taskChapterId,item.requestId,ep.requestId);
  const chapter:OnlineChapter={id:logical,name,order:Number.isFinite(order)?order:index+1,groupTitle:str(base.groupTitle),requestId:requestId||null,storageId:storage,extern:obj(base.extern)};
  const docs=mapped.map((image,j)=>({id:logical,originalName:str(images[j].name??images[j].path),path:image.originalPath,fileServer:'',storageChapterId:storage,extern:{}}));
  return {chapter,snapshot:{epId:logical,epName:name,epPages:String(docs.length),length:docs.length,docs},images:mapped};
 });
 const originalCover=obj(info.cover),coverFile=relative.find(path=>!path.includes('/')&&/^cover\.[^.]+$/i.test(path));
 // Breeze 的导出器在 cover.extern.path 缺失时使用 comicId.jpg。
 const coverPath=firstNonEmpty(originalCover.path,obj(originalCover.extern).path,`${comicId}.jpg`);
 const metadata:OfflineComicMetadata={description:str(info.description),cover:coverFile?{...originalCover,path:coverPath}:originalCover,creator:obj(info.creator),titleMeta:Array.isArray(info.titleMeta)?info.titleMeta:[],metadata:Array.isArray(info.metadata)?info.metadata:[]};
 return {source,comicId,title,metadata,...(coverPath&&coverFile?{cover:{archivePath:prefix+coverFile,originalPath:coverPath}}:{}),chapters:result};
}
