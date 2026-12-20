import type {ComicPluginRuntime} from './unifiedComicPlugin';
import {PluginInvocationError} from './bundleDispatcher';

const obj=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const list=(value:unknown):unknown[]=>Array.isArray(value)?value:[];
const str=(value:unknown)=>value==null?'':String(value);
export function homeErrorMessage(error:unknown):string{return error instanceof PluginInvocationError&&error.rawMessage.trim()?error.rawMessage:error instanceof Error?error.message:String(error);}
export type HomeRequest={fnPath:string;core:Record<string,unknown>;extern:Record<string,unknown>};
export type HomeTab={id:string;title:string;request:HomeRequest|null;filter:HomeRequest|null;page:Record<string,unknown>;actions:Record<string,unknown>[];functionId?:string};
export type HomeItem={id:string;title:string;data:Record<string,unknown>};
export type FilterOption={label:string;value:string;core:Record<string,unknown>;extern:Record<string,unknown>;children:FilterOption[]};
export type FilterField={key:string;label:string;options:FilterOption[]};
export type PageNode={type:string;title:string;action:Record<string,unknown>;items:Record<string,unknown>[];children:PageNode[]};

/** 与 ComicListPage 一致，仅云收藏场景携带当前文件夹上下文。 */
export function collectionTargetId(config:HomeRequest,filter:{core:Record<string,unknown>;extern:Record<string,unknown>}):string|undefined{
 const core={...config.core,...filter.core},extern={...config.extern,...filter.extern};
 if(config.fnPath!=='getCloudFavoriteData'&&str(extern.source)!=='cloudFavorite')return undefined;
 return str(core.folderId??extern.folderId).trim()||undefined;
}

/** 与 DiscoverSchemeRenderer 一致：node.key 引用页面 data 的同名数组。 */
export function parseHomePage(page:unknown):PageNode {
 const envelope=obj(page),scheme=obj(envelope.scheme),data=obj(envelope.data);
 const parse=(value:unknown):PageNode=>{const node=obj(value);return {type:str(node.type),title:str(node.title),action:obj(node.action),items:list(data[str(node.key)]).map(obj),children:list(node.children).map(parse)};};
 return parse(scheme.body);
}

function request(value:unknown):HomeRequest|null{
 const raw=obj(value),nested=obj(raw.request);
 const path=[raw.fnPath,raw.fn_path,raw.fn,raw.function,nested.fnPath,nested.fn_path,nested.fn,nested.function].map(str).find(x=>x.trim())?.trim()??'';
 return path?{fnPath:path,core:obj(raw.core),extern:obj(raw.extern)}:null;
}
export function parseHomeTabs(response:unknown):HomeTab[]{
 const data=obj(obj(response).data),pages=list(data.pages),tabs=pages.length?pages:list(data.tabs);
 return tabs.flatMap((value,index)=>{const tab=obj(value);if(!Object.keys(tab).length)return [];const scene=obj(tab.scene),body=obj(scene.body),header=obj(tab.header);const actions=list(header.actions??tab.actions).map(obj);return [{id:str(tab.id??tab.key).trim()||`tab_${index}`,title:str(tab.title),request:Object.keys(body).length?request(body.request):request(scene.list),filter:request(scene.filter),page:obj(tab.page),actions}];});
}
export async function loadHomeTabs(plugin:ComicPluginRuntime,kind:'home'|'cloud'='home'):Promise<HomeTab[]>{return parseHomeTabs(await plugin.call(kind==='cloud'?'getPluginCloudFavoritePagesBundle':'getPluginHomePagesBundle',[{extern:{}}]));}
function option(value:unknown):FilterOption {const raw=obj(value),result=obj(raw.result);return {label:str(raw.label??raw.value),value:str(raw.value),core:obj(result.core),extern:obj(result.extern),children:list(raw.children).map(option)};}
export async function loadHomeFilter(plugin:ComicPluginRuntime,requestConfig:HomeRequest):Promise<{title:string;fields:FilterField[];defaults:Record<string,string>}>{
 const response=obj(await plugin.call(requestConfig.fnPath,[{...requestConfig.core,extern:requestConfig.extern}]));const scheme=obj(response.scheme),data=obj(response.data),values=obj(data.values);const defaults:Record<string,string>={};for(const [key,value] of Object.entries(values))defaults[key]=str(value);
 return {title:str(scheme.title),fields:list(scheme.fields).map(obj).filter(field=>field.kind==='choice'&&str(field.key).trim()).map(field=>({key:str(field.key),label:str(field.label),options:list(field.options).map(option)})),defaults};
}
export function resolveHomeFilter(fields:FilterField[],defaults:Record<string,string>,selected:Record<string,string>){
 const values:Record<string,string>={},core:Record<string,unknown>={},extern:Record<string,unknown>={};
 const find=(items:FilterOption[],value:string):FilterOption|undefined=>{for(const item of items){if(item.value===value)return item;const child=find(item.children,value);if(child)return child;}return undefined;};
 for(const field of fields){const wanted=(selected[field.key]||defaults[field.key]||'').trim(),found=(wanted?find(field.options,wanted):undefined)??field.options[0];if(found){values[field.key]=found.value;Object.assign(core,found.core);Object.assign(extern,found.extern);}}
 return {values,core,extern};
}
/** 和源筛选一致，仅展示当前选择路径上的子级；单一父节点自动展开。 */
export function visibleHomeChoiceLevels(options:FilterOption[],selected:string):Array<{options:FilterOption[];selected:string}>{
 const path=(items:FilterOption[]):FilterOption[]|null=>{for(const item of items){if(item.value===selected)return [item];const found=path(item.children);if(found)return [item,...found];}return null;};
 const selectedPath=path(options)??[];const levels:Array<{options:FilterOption[];selected:string}>=[];let current=options,index=0;
 while(current.length){if(!(current.length===1&&current[0].children.length))levels.push({options:current,selected:selectedPath[index]?.value??''});const choice=selectedPath[index];if(!choice?.children.length)break;current=choice.children;index++;}
 return levels;
}
export async function loadHomeScenePage(plugin:ComicPluginRuntime,config:HomeRequest,page:number,filter:{core:Record<string,unknown>;extern:Record<string,unknown>}):Promise<{items:HomeItem[];hasReachedMax:boolean}>{
 const response=obj(await plugin.call(config.fnPath,[{page,...config.core,...filter.core,extern:{...config.extern,...filter.extern}}]));const data=obj(response.data),raw=obj(data.raw);let items=list(data.items);if(!items.length)items=list(raw.content).length?list(raw.content):list(raw.list);
 const parsed=items.map(obj).map(item=>({id:str(item.id),title:str(item.title),data:item}));
 return {items:parsed,hasReachedMax:data.hasReachedMax===true||parsed.length===0};
}
