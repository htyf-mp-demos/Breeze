import {installPluginFromUrl, type InstalledPlugin, type PluginRegistry} from './pluginRegistry';
import {normalizePluginId} from './unifiedComicPlugin';
import {withNetworkTimeout} from './networkTimeout';

export interface CloudPlugin {repo:string;iconUrl?:string;home?:string;githubRepository?:string;id:string;name:string;description:string;version:string;npmName:string;updateUrl:string}
const direct='https://raw.githubusercontent.com/deretame/Breeze-plugin-list/main/plugins_data.json';
const api='https://api.windy-78.site/plugin-list';
const versionUrl='https://breeze-version.s3.bitiful.net/plugin-list-version.json';
const cdn=['https://jsdelivr.topthink.com/','https://cdn.jsdmirror.com/','https://cdn.jsdmirror.cn/','https://www.webcache.cn/','https://jsd.onmicrosoft.cn/','https://cdn.jsdelivr.net/'];
const catalogCdn=['https://cdn.jsdmirror.com/','https://cdn.jsdmirror.cn/','https://jsd.onmicrosoft.cn/','https://cdn.jsdelivr.net/'];
const proxies=['https://v4.gh-proxy.org/','https://gh-proxy.org/','https://v6.gh-proxy.org/','https://cdn.gh-proxy.org/'];
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const str=(value:unknown)=>value==null?'':String(value).trim();

function metadata(m:Record<string,unknown>) {
 const iconUrl=str(m.iconUrl),home=str(m.home),githubRepository=str(m['breeze-plugin-github-repository']);
 return {...(iconUrl&&{iconUrl}),...(home&&{home}),...(githubRepository&&{githubRepository})};
}
export function cloudAuthor(repo:string){
 const parts=repo.trim().split('/');
 const owner=parts[0]?.trim()||'';
 return parts.length===2&&/^[\w.-]+$/.test(owner)?owner:'';
}
export function webLink(value?:string) {
 if(!value||!/^https?:\/\//i.test(value))return '';
 try{return new URL(value).hostname?value:'';}catch{return '';}
}
export function cloudRepository(item:CloudPlugin){
 return webLink(item.githubRepository)||(/^[\w.-]+\/[\w.-]+$/.test(item.repo)?'https://github.com/'+item.repo:'');
}
export function filterCloudPlugins(items:CloudPlugin[],query:string) {
 const key=query.trim().toLowerCase();
 return !key?items:items.filter(item=>[item.name,cloudAuthor(item.repo),item.repo].some(value=>value.toLowerCase().includes(key)));
}
export function parseCloudCatalog(value:unknown):CloudPlugin[] {
 if(!Array.isArray(value))throw new Error('云图源列表格式错误');
 return value.flatMap(raw=>{const item=record(raw),m=record(item.manifest),id=normalizePluginId(str(m.uuid));if(!id)return [];return [{repo:str(item.repo),id,name:str(m.name)||str(item.repo)||id,description:str(m.describe),version:str(m.version),npmName:str(m.npmName),updateUrl:str(m.updateUrl),...metadata(m)}];});
}
async function fetchJson(url:string,fetchImpl:typeof fetch,timeoutMs=15000):Promise<unknown>{
 return withNetworkTimeout(async signal=>{const response=await fetchImpl(url,{headers:{Accept:'application/json'},signal});if(!response.ok)throw new Error(`HTTP ${response.status}`);return response.json();},timeoutMs);
}
/** 优先源站 API，失败后使用版本化 CDN，最后 GitHub 镜像和原地址。 */
export async function fetchCloudCatalog(fetchImpl:typeof fetch=fetch,timeoutMs=15000):Promise<CloudPlugin[]> {
 try{return parseCloudCatalog(await fetchJson(api,fetchImpl,timeoutMs));}catch{/* 使用源端回退通道。 */}
 let version:string|undefined;
 try{version=str(record(await fetchJson(versionUrl,fetchImpl,timeoutMs)).version)||'latest';}catch{/* 与源端一致，版本接口失败时直接尝试 GitHub。 */}
 const urls=[...(version?catalogCdn.map(base=>`${base}gh/deretame/Breeze-plugin-list@${version}/plugins_data.json`):[]),...proxies.map(base=>`${base}/${direct}`),direct];
 let last:unknown;for(const url of urls)try{return parseCloudCatalog(await fetchJson(url,fetchImpl,timeoutMs));}catch(error){last=error;}
 throw last instanceof Error?last:new Error('云图源列表加载失败');
}
/** 安装云清单指定身份；任何下载或身份错误都不会替换现有图源。 */
export async function installCloudPlugin(options:{item:CloudPlugin;registry:PluginRegistry;inspect:(bundle:string)=>Promise<unknown>;builtinIds:readonly string[];fetchImpl?:typeof fetch;replaceExisting?:boolean}):Promise<InstalledPlugin>{
 const {item}=options,fetchImpl=options.fetchImpl??fetch;
 if(!item.npmName&&!item.updateUrl)throw new Error('该图源未提供下载地址');
 const inspect=async(bundle:string)=>{const info=await options.inspect(bundle),root=record(info),data=record(root.data),id=normalizePluginId(str(root.uuid)||str(data.uuid));if(id!==item.id)throw new Error(`图源 ID 不一致：期望 ${item.id}，实际 ${id||'空'}`);return info;};
 let last:unknown;
 if(item.npmName){
  for(const ext of ['.cjs.br','.cjs'])for(const base of cdn){
   const url=`${base}npm/${item.npmName}@${item.version}/dist/${item.npmName}.bundle${ext}`;
   try{return await installPluginFromUrl({url,registry:options.registry,inspect,builtinIds:options.builtinIds,allowBuiltinUpdate:true,fetchImpl,replace:options.replaceExisting!==false});}catch(error){const existing=options.replaceExisting===false?options.registry.get(item.id):null;if(existing)return existing;last=error;}
  }
 }
 if(item.updateUrl){
  const update=new URL(item.updateUrl);if(!['http:','https:'].includes(update.protocol))throw new Error('更新地址必须是 HTTP 或 HTTPS');
  const urls=['api.github.com','www.api.github.com'].includes(update.hostname)?[...proxies.map(base=>`${base}${item.updateUrl}`),item.updateUrl]:[item.updateUrl];
  for(const url of urls)try{
   const release=record(await fetchJson(url,fetchImpl));const assets=Array.isArray(release.assets)?release.assets.map(record):[];
   const find=(ext:string)=>assets.find(asset=>str(asset.name).toLowerCase().endsWith(ext)&&str(asset.browser_download_url));
   const asset=find('.cjs.br')??find('.cjs');if(!asset)throw new Error('未找到 .cjs.br 或 .cjs 图源资源');
   return await installPluginFromUrl({url:str(asset.browser_download_url),registry:options.registry,inspect,builtinIds:options.builtinIds,allowBuiltinUpdate:true,fetchImpl,replace:options.replaceExisting!==false});
  }catch(error){const existing=options.replaceExisting===false?options.registry.get(item.id):null;if(existing)return existing;last=error;}
 }
 throw last instanceof Error?last:new Error('云图源下载失败');
}
