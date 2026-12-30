import {clearPluginDebug} from './pluginDebug';
import type {StringStorage} from './configRoutes';
import {normalizePluginId} from './unifiedComicPlugin';
import {decodePluginScriptBytes} from './pluginScriptBytes';
import {withNetworkTimeout} from './networkTimeout';
export interface InstalledPlugin {id:string;name:string;version:string;bundle:string;enabled:boolean;sourceUrl:string}
const key='reader:installedPlugins:v1';
const orderKey='reader:pluginOrder:v1';
function object(value:unknown):Record<string,unknown>{return value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};}
export function parsePluginInfo(value:unknown):{id:string;name:string;version:string} {
  const root=object(value),data=object(root.data);
  const pick=(field:string)=>String(root[field]??'').trim()||String(data[field]??'').trim();
  const id=normalizePluginId(pick('uuid'));if(!id)throw new Error('getInfo 返回缺少 uuid');
  return {id,name:pick('name')||id,version:pick('version')||'0.0.0'};
}
/** 独立保存用户安装的脚本，内置图源不在此注册表中。 */
export class PluginRegistry {
  private readonly removing=new Set<string>();
  constructor(private readonly storage:StringStorage){}
  async withRemoval(id:string,bundle:string,operation:(commit:()=>void)=>Promise<void>){
    if(this.removing.has(id))throw Error('插件正在删除');
    if(this.get(id)?.bundle!==bundle)throw Error('原插件已删除或变更，请重试');
    this.removing.add(id);
    try{await operation(()=>{
      if(!this.removing.has(id)||this.get(id)?.bundle!==bundle)throw Error('原插件已删除或变更，请重试');
      this.removeRecord(id);
    });}finally{this.removing.delete(id);}
  }
  private stored():InstalledPlugin[] {
    try{const items:unknown=JSON.parse(this.storage.getString(key)??'[]');if(!Array.isArray(items))return [];return items.filter((item):item is InstalledPlugin=>{const x=object(item);return typeof x.id==='string'&&!!x.id&&typeof x.name==='string'&&typeof x.version==='string'&&typeof x.bundle==='string'&&!!x.bundle&&typeof x.enabled==='boolean'&&typeof x.sourceUrl==='string';});}catch{return [];}
  }
  private order():string[]{try{const value:unknown=JSON.parse(this.storage.getString(orderKey)??'[]');return Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&!!id))]:[];}catch{return [];}}
  /** 自定义顺序优先；新图源按安装顺序追加。 */
  list():InstalledPlugin[] {const items=this.stored(),positions=new Map(this.order().map((id,index)=>[id,index]));return items.map((item,index)=>({item,index})).sort((a,b)=>(positions.get(a.item.id)??Infinity)-(positions.get(b.item.id)??Infinity)||a.index-b.index).map(entry=>entry.item);}
  get(id:string){return this.list().find(item=>item.id===normalizePluginId(id))??null;}
  save(item:InstalledPlugin,replace=false){if(this.removing.has(item.id))throw Error("插件正在删除");const items=this.stored(),index=items.findIndex(value=>value.id===item.id);if(index>=0&&!replace)throw new Error('图源已存在');if(index>=0)items[index]=item;else items.push(item);this.storage.set(key,JSON.stringify(items));}
  setEnabled(id:string,enabled:boolean){const items=this.stored(),item=items.find(value=>value.id===id);if(!item)return false;item.enabled=enabled;this.storage.set(key,JSON.stringify(items));return true;}
  remove(id:string){if(this.removing.has(id))throw Error("插件正在删除");return this.removeRecord(id);}
  private removeRecord(id:string){const items=this.stored(),next=items.filter(item=>item.id!==id);if(next.length===items.length)return false;this.storage.set(key,JSON.stringify(next));clearPluginDebug(this.storage,id);this.storage.set(orderKey,JSON.stringify(this.order().filter(value=>value!==id)));return true;}
  /** 合并弹窗打开后新增的图源，忽略重复和已删除的条目。 */
  reorder(ids:readonly string[]):void {const current=this.list().map(item=>item.id),valid=new Set(current),seen=new Set<string>(),ordered:string[]=[];for(const id of [...ids,...current])if(valid.has(id)&&!seen.has(id)){seen.add(id);ordered.push(id);}this.storage.set(orderKey,JSON.stringify(ordered));}
  resetOrder():void {this.storage.set(orderKey,'[]');}
}
/** 先验证元数据再提交，失败不会覆盖已有图源。 */
export interface PluginReplacement {expected?:Pick<InstalledPlugin,"id"|"bundle">;isCurrent?:()=>boolean}
export async function installPluginScript(options:PluginReplacement & {bundle:string;sourceUrl:string;registry:PluginRegistry;inspect:(bundle:string)=>Promise<unknown>;builtinIds:readonly string[];replace?:boolean;allowBuiltinUpdate?:boolean}):Promise<InstalledPlugin> {
  const bundle=options.bundle.trim();if(!bundle||bundle.length>8*1024*1024)throw new Error('图源脚本为空或超过 8 MiB');
  if(/^\s*<!doctype html|^\s*<html/i.test(bundle))throw new Error('内容是网页而非图源脚本');
  const info=parsePluginInfo(await options.inspect(bundle));if(options.builtinIds.includes(info.id)&&!options.allowBuiltinUpdate)throw new Error('不能覆盖内置图源');
  if(options.isCurrent&&!options.isCurrent())throw Error('已取消安装');
  const expected=options.expected;
  if(expected){
    if(info.id!==normalizePluginId(expected.id))throw Error('插件 ID 不一致，无法更新');
    if(options.registry.get(info.id)?.bundle!==expected.bundle)throw Error('原插件已删除或变更，请重试');
  }
  const record={...info,bundle,enabled:true,sourceUrl:options.sourceUrl};options.registry.save(record,expected?true:options.replace);return record;
}
export async function installPluginFromUrl(options:PluginReplacement & {url:string;registry:PluginRegistry;inspect:(bundle:string)=>Promise<unknown>;fetchImpl?:typeof fetch;builtinIds:readonly string[];replace?:boolean;allowBuiltinUpdate?:boolean;timeoutMs?:number}):Promise<InstalledPlugin> {
  const url=new URL(options.url.trim());if(url.protocol!=='https:'&&url.protocol!=='http:')throw new Error('仅支持 HTTP 或 HTTPS 图源地址');
  let lastError:unknown,bundle:string|undefined;
  for(const candidate of pluginDownloadCandidates(url.toString())){
    try{
      const bytes=await withNetworkTimeout(async signal=>{const response=await (options.fetchImpl??fetch)(candidate,{headers:{Accept:'*/*'},signal});if(!response.ok)throw new Error(`HTTP ${response.status}`);return new Uint8Array(await response.arrayBuffer());},options.timeoutMs??30000);
      const body=decodePluginScriptBytes(bytes,url.pathname.toLowerCase().endsWith('.br'));
      if(!body.trim())throw new Error('下载到的插件脚本为空');
      if(/^\s*<!doctype html|^\s*<html/i.test(body))throw new Error('内容是网页而非图源脚本');
      bundle=body;break;
    }catch(error){lastError=error;}
  }
  if(bundle===undefined)throw lastError instanceof Error?lastError:new Error('下载图源失败');
  // 下载通道失败可以切换镜像；身份检查或执行失败不能静默换源。
  return installPluginScript({...options,bundle,sourceUrl:url.toString()});
}

const githubMirrors=['https://v4.gh-proxy.org/','https://gh-proxy.org/','https://v6.gh-proxy.org/','https://cdn.gh-proxy.org/'];
/** GitHub 脚本先尝试源端配置的代理，其他地址只请求原地址。 */
export function pluginDownloadCandidates(sourceUrl:string):string[]{
  const url=new URL(sourceUrl),github=['raw.githubusercontent.com','github.com','www.github.com'].includes(url.hostname);
  return [...(github?githubMirrors.map(base=>`${base}/${sourceUrl}`):[]),sourceUrl];
}

