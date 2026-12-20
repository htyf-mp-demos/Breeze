import jssdk from '@htyf-mp/js-sdk';
import {breezeStorage} from '../storage/storage';
import {PluginRegistry} from '../plugin/pluginRegistry';
import {openHtyfComicPlugin} from '../plugin/htyfPluginRuntime';
import {createHtyfReadImageService} from './htyfReadImageService';
import QuickCrypto from 'react-native-quick-crypto';
import {fetchDownloadChapter} from './downloadChapterSnapshot';
import {cleanupHtyfDownloadJournal,downloadHtyfChapter,downloadJournal,isHtyfOfflineChapterAvailable,offlineLibrary,removeHtyfComicDownloadFiles} from './htyfOfflineLibrary';
import {findDownloadedChapter} from './offlineLibrary';
import {retryDownloadImage} from './downloadImageRetry';
import {readRetryDownloadUntilSuccess} from './downloadSettings';
import {waitForDownload} from './downloadCancellation';
import {resolveDownloadConcurrency} from './downloadConcurrency';
import {DownloadQueue} from './downloadQueue';
import {prepareOfflineCover} from './offlineCover';
import {htyfAssetFiles} from '../storage/htyfAssetFiles';
import {writeHtyfAsset} from './htyfAssetStore';
import {readDownloadImage} from './readDownloadImage';

const registry=new PluginRegistry(breezeStorage);
/** 使用与页面隔离的 QuickJS 上下文，切换页面或图源不会销毁下载任务。 */
export const htyfDownloadQueue=new DownloadQueue(breezeStorage,async(task,signal,progress)=>{
  const installed=registry.get(task.source);
  if(!installed?.enabled)throw new Error('图源未安装或已停用');
  const runtime=await openHtyfComicPlugin(task.source,installed.bundle,signal);
  const cancel=()=>runtime.dispose();signal.addEventListener('abort',cancel,{once:true});
  try{
    if(signal.aborted)throw new Error('下载已取消');
    await waitForDownload(removeHtyfComicDownloadFiles({source:task.source,comicId:task.comicId,downloadRoot:`${jssdk.getDocumentDir()}/breeze/download`}),signal);
    const root=`${jssdk.getDocumentDir()}/breeze/download`;
    const images=createHtyfReadImageService({pluginId:task.source,plugin:runtime.imagePlugin,pluginBundle:runtime.bundle,roots:{download:root,cache:`${jssdk.getCachesDir()}/breeze/images`}});
    const isJm=await waitForDownload(images.isJm(),signal),record=offlineLibrary.get(task.source,task.comicId),index=findDownloadedChapter(record,task.chapter,isJm);
    if(record&&index>=0&&await isHtyfOfflineChapterAvailable(task.source,task.comicId,record.chapters[index],root,signal)){if(!record.comicMetadata)offlineLibrary.updateMetadata(task.source,task.comicId,task.comicMetadata);downloadJournal.clear({source:task.source,comicId:task.comicId,chapterId:task.chapter.id});return;}
    const comicMetadata=record?(record.comicMetadata??task.comicMetadata):await prepareOfflineCover(task.comicMetadata,async({url,path})=>{await retryDownloadImage(async()=>{const request={url,path,comicId:task.comicId,chapterId:'',isCover:true};await readDownloadImage({load:skipLegacy=>images.get({...request,forDownload:true,skipLegacy,signal}),read:found=>waitForDownload(htyfAssetFiles.read({path:found,location:'canonicalCache'}),signal),removeCache:found=>images.removeCorruptCache(request,found),commit:async bytes=>{await writeHtyfAsset({from:task.source,path,comicId:task.comicId,chapterId:'',isCover:true},root,bytes);},signal});},signal,{maxAttempts:10,shouldRetryUntilSuccess:()=>readRetryDownloadUntilSuccess(breezeStorage),interruptInFlight:false});},signal);
    const {snapshot,downloadChapterId}=await retryDownloadImage(()=>fetchDownloadChapter(runtime.plugin,{comicId:task.comicId,chapter:task.chapter,hashChapterId:id=>QuickCrypto.createHash('md5').update(id).digest('hex')}),signal,{shouldRetryUntilSuccess:()=>readRetryDownloadUntilSuccess(breezeStorage),retryOn:()=>true});
    const concurrency=await resolveDownloadConcurrency(runtime.plugin,signal);
    await downloadHtyfChapter({concurrency,source:task.source,comicId:task.comicId,title:task.title,comicMetadata,chapter:task.chapter,snapshot,downloadChapterId,images,downloadRoot:root,signal,shouldRetryUntilSuccess:()=>readRetryDownloadUntilSuccess(breezeStorage),onProgress:progress});
  }finally{signal.removeEventListener('abort',cancel);runtime.dispose();}
},task=>cleanupHtyfDownloadJournal({source:task.source,comicId:task.comicId,chapterId:task.chapter.id},`${jssdk.getDocumentDir()}/breeze/download`));
