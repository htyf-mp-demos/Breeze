import type {ComicImportPlan} from './comicImportPlan';
import type {OfflineComic} from './offlineLibrary';
import {CURRENT_IMAGE_REVISION} from './imageRevision';

export interface ImportAssetIdentity {source:string;comicId:string;chapterId:string;storageChapterId:string;path:string;isCover:boolean;jmDecoded:boolean}
export interface ImportCopy {archivePath:string;targetPath:string}

/** 先构建完整写入计划，再触碰下载目录；目标路径由现有下载路径规则计算。 */
export function planComicImportWrites(plan:ComicImportPlan,options:{now:Date;jmDecoded:boolean;pathFor:(identity:ImportAssetIdentity)=>string}):{record:OfflineComic;copies:ImportCopy[]} {
 if(!plan.source.trim()||!plan.comicId.trim()||!plan.chapters.length||!Number.isFinite(options.now.getTime()))throw new Error('导入漫画数据无效');
 const copies:ImportCopy[]=[],paths=new Map<string,string>();
 const add=(archivePath:string,identity:ImportAssetIdentity)=>{
  if(!archivePath||archivePath.startsWith('/')||archivePath.includes('\\')||archivePath.split('/').some(part=>!part||part==='.'||part==='..'))throw new Error('导入图片路径无效');
  const targetPath=options.pathFor(identity);if(!targetPath.startsWith('/'))throw new Error('下载图片路径无效');
  const previous=paths.get(targetPath);if(previous&&previous!==archivePath)throw new Error('多张图片映射到同一下载路径');
  if(!previous){paths.set(targetPath,archivePath);copies.push({archivePath,targetPath});}
 };
 const base={source:plan.source,comicId:plan.comicId};
 if(plan.cover)add(plan.cover.archivePath,{...base,chapterId:'',storageChapterId:'',path:plan.cover.originalPath,isCover:true,jmDecoded:false});
 const chapters=plan.chapters.map(item=>{
  if(!item.chapter.id.trim()||(!item.images.length&&item.chapter.extern?.breezeEmpty!==true)||item.images.length!==item.snapshot.docs.length)throw new Error('导入章节数据无效');
  item.images.forEach((image,index)=>{
   const page=item.snapshot.docs[index];if(page.path!==image.originalPath||page.storageChapterId!==image.storageChapterId)throw new Error('导入图片与章节记录不一致');
   add(image.archivePath,{...base,chapterId:item.snapshot.epId,storageChapterId:image.storageChapterId,path:image.originalPath,isCover:false,jmDecoded:options.jmDecoded});
  });
  return {chapter:item.chapter,snapshot:item.snapshot,imageRevision:CURRENT_IMAGE_REVISION,imageKind:options.jmDecoded?'jm' as const:'plain' as const,...(options.jmDecoded?{jmDecoded:true}:{})};
 });
 const timestamp=options.now.toISOString();return {record:{...base,title:plan.title,chapters,updatedAt:timestamp,downloadedAt:timestamp,comicMetadata:plan.metadata},copies};
}
