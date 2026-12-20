import type {InstalledPlugin} from './pluginRegistry';
type Store={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
const key='home:source:v1';
/** 已选择的首页图源被删除或停用时选择其他可用图源；没有图源则返回空值。 */
export function initialHomeSource(store:Store,installed:readonly InstalledPlugin[],builtins:readonly string[],fallback:string,preferred?:string):string {
 const id=store.getString(key)?.trim()??'',record=installed.find(plugin=>plugin.id===id);
 if(id&&(record?record.enabled:builtins.includes(id)))return id;
 const preferredRecord=installed.find(plugin=>plugin.id===preferred&&plugin.enabled);
 return preferredRecord?.id??builtins.find(candidate=>installed.find(plugin=>plugin.id===candidate)?.enabled!==false)??installed.find(plugin=>plugin.enabled)?.id??fallback;
}
export function saveHomeSource(store:Store,id:string):void {if(id.trim())store.set(key,id.trim());}
