import {ImageCancelledError,ImageEmptyError,ImageNotFoundError} from './imageLoader';
import {waitForDownload} from './downloadCancellation';

function retryDelay(signal?:AbortSignal):Promise<void>{
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(new Error('下载已取消'));return;}
    const onAbort=()=>{clearTimeout(timer);signal?.removeEventListener('abort',onAbort);reject(new Error('下载已取消'));};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',onAbort);resolve();},1000);
    signal?.addEventListener('abort',onAbort,{once:true});
  });
}
/** 下载任务只停止等待共享请求，不能中断正在被阅读器使用的底层请求。 */
export async function retryDownloadImage<T>(load:()=>Promise<T>,signal?:AbortSignal,options:{maxAttempts?:number;delay?:()=>Promise<void>;shouldRetryUntilSuccess?:()=>boolean;retryOn?:(error:unknown)=>boolean;interruptInFlight?:boolean}={}):Promise<T>{
  const limit=Math.max(1,options.maxAttempts??4);
  for(let attempt=1;;attempt++){
    if(signal?.aborted)throw new Error('下载已取消');
    try{const result=await (options.interruptInFlight===false?load():waitForDownload(load(),signal));if(signal?.aborted)throw new Error('下载已取消');return result;}
    catch(error){
      if(signal?.aborted)throw new Error('下载已取消');
      const status=error&&typeof error==='object'&&'statusCode' in error?(error as {statusCode?:unknown}).statusCode:undefined;
      const message=String(error);
      const retryable=options.retryOn?options.retryOn(error):!(error instanceof ImageNotFoundError||error instanceof ImageEmptyError||status===404||status===422);
      if(error instanceof ImageCancelledError||message.includes('__QJS_RUNTIME_CANCELLED__')||message.includes('__DOWNLOAD_TASK_CANCELLED__')||!retryable||(attempt>=limit&&!options.shouldRetryUntilSuccess?.()))throw error;
      await (options.delay?waitForDownload(options.delay(),signal):retryDelay(signal));
    }
  }
}
