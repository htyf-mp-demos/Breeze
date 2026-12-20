import type {CloudPlugin} from './cloudCatalog';
import type {InstalledPlugin} from './pluginRegistry';

export const DEFAULT_SOURCE_ID='65c18db5-eb13-40d0-9ab4-31f473536aa1';
const marker='reader:defaultSourceInitialized:v1';
type Store={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
type Registry={list:()=>InstalledPlugin[]};
type Options={store:Store;registry:Registry;fetchCatalog:()=>Promise<CloudPlugin[]>;install:(item:CloudPlugin)=>Promise<unknown>};
let pending:Promise<void>|null=null;

/** 只自动安装一次；失败可重试，用户后来删除或停用不会自动恢复。 */
export function initializeDefaultSource(options:Options):Promise<void>{
 if(pending)return pending;
 const run=async()=>{
  if(options.store.getString(marker)==='1')return;
  if(options.registry.list().some(source=>source.id===DEFAULT_SOURCE_ID)){options.store.set(marker,'1');return;}
  const item=(await options.fetchCatalog()).find(source=>source.id===DEFAULT_SOURCE_ID);
  if(!item)throw new Error('云端目录没有找到再漫画');
  if(!options.registry.list().some(source=>source.id===DEFAULT_SOURCE_ID))await options.install(item);
  options.store.set(marker,'1');
 };
 pending=run().finally(()=>{pending=null;});
 return pending;
}
