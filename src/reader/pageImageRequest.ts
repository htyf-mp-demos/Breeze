import type {ReadPage} from './readSnapshot';
/** 章节逻辑 ID 用于解码，存储 ID 只用于文件路径；两者不能互换。 */
export function pageImageRequest(page:ReadPage,comicId:string,chapterId:string,offlineOnly=false){
  return {url:page.fileServer,path:page.path,comicId,chapterId,storageChapterId:page.storageChapterId,extern:page.extern,offlineOnly,...(offlineOnly&&page.offlineJmDecoded!==undefined?{jmDecoded:page.offlineJmDecoded}:{})};
}
