import type {FollowRecord} from '../sync/followRecord';
import type {OnlineChapter} from './chapterAdapter';

/** 与源检测一致最多尝试三次，间隔一秒；取消后不返回可写入的结果。 */
export async function detectFollowChapters(options:{follow:FollowRecord;fetch:()=>Promise<OnlineChapter[]>;current:()=>boolean;delay:(ms:number)=>Promise<void>}):Promise<{count:number;title:string}|null|undefined>{
  for(let attempt=0;attempt<3;attempt++){
    if(!options.current())return undefined;
    try{const chapters=await options.fetch();if(!options.current())return undefined;const latest=chapters.reduce<OnlineChapter|null>((best,item)=>!best||item.order>best.order?item:best,null);return {count:chapters.length,title:latest?.name??''};}
    catch{if(!options.current())return undefined;if(attempt<2){await options.delay(1000);if(!options.current())return undefined;}}
  }
  return null;
}

/** 页面离开时释放正在执行的图源，迟到初始化结果也必须释放。 */
export async function withFollowRuntime<T extends {dispose():void},R>(signal:AbortSignal,open:(signal:AbortSignal)=>Promise<T>,work:(runtime:T)=>Promise<R>):Promise<R> {
  if(signal.aborted)throw new Error('追更检查已取消');
  let runtime:T|null=null,disposed=false;
  const dispose=()=>{if(runtime&&!disposed){disposed=true;runtime.dispose();}};
  let rejectAbort:(reason:Error)=>void=()=>{};
  const cancelled=new Promise<never>((_,reject)=>{rejectAbort=reject;});
  const onAbort=()=>{dispose();rejectAbort(new Error('追更检查已取消'));};
  signal.addEventListener('abort',onAbort,{once:true});
  const opening=Promise.resolve().then(()=>open(signal)).then(value=>{runtime=value;if(signal.aborted)dispose();return value;});
  try{
    const opened=await Promise.race([opening,cancelled]);
    if(signal.aborted)throw new Error('追更检查已取消');
    return await Promise.race([Promise.resolve().then(()=>work(opened)),cancelled]);
  }finally{signal.removeEventListener('abort',onAbort);dispose();}
}
