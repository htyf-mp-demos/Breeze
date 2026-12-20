import {searchOnlineComics} from '../reader/onlineComic';
import type {ComicPluginRuntime} from './unifiedComicPlugin';

export interface AggregateSource {id:string;name:string;bundle?:string}
export type AggregateItems=Awaited<ReturnType<typeof searchOnlineComics>>['items'];
export type AggregateRuntime={plugin:ComicPluginRuntime;dispose:()=>void};

const cancelled=()=>{const error=new Error('搜索已取消');error.name='AbortError';return error;};
/** 各图源独立取消；若初始化迟到，仍须释放新建运行时。 */
export async function searchAggregateSource(source:AggregateSource,keyword:string,extern:Record<string,unknown>,open:(source:AggregateSource,signal?:AbortSignal)=>Promise<AggregateRuntime>,signal?:AbortSignal):Promise<AggregateItems>{
 if(signal?.aborted)throw cancelled();
 let runtime:AggregateRuntime|undefined;
 const release=()=>{const owned=runtime;runtime=undefined;owned?.dispose();};
 let onAbort:()=>void=()=>{};
 const abort=new Promise<never>((_,reject)=>{onAbort=()=>{release();reject(cancelled());};signal?.addEventListener('abort',onAbort,{once:true});});
 const opening=Promise.resolve().then(()=>{if(signal?.aborted)throw cancelled();return open(source,signal);}).then(value=>{if(signal?.aborted){value.dispose();throw cancelled();}runtime=value;return value;});
 try{const active=await Promise.race([opening,abort]);if(signal?.aborted)throw cancelled();return (await Promise.race([searchOnlineComics(active.plugin,{keyword,page:1,isSearchAggregate:false,extern}),abort])).items;}
 finally{signal?.removeEventListener('abort',onAbort);release();}
}
