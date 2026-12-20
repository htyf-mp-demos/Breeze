import {deleteDownloadedChapter} from './deleteDownloadedChapter';
import {htyfDownloadQueue} from './htyfDownloadQueue';
import {deleteHtyfOfflineChapter,offlineLibrary} from './htyfOfflineLibrary';

export function deleteHtyfDownloadedChapter(options:{source:string;comicId:string;chapterId:string;downloadRoot:string}){
  return deleteDownloadedChapter({...options,queue:htyfDownloadQueue,getRecord:()=>offlineLibrary.get(options.source,options.comicId),remove:()=>deleteHtyfOfflineChapter(options)});
}
