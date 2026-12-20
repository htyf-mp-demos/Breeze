import type {ComicPluginRuntime} from './unifiedComicPlugin';
const obj=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const str=(value:unknown)=>value==null?'':String(value);
export type AdvancedField={key:string;label:string;kind:'choice'|'multiChoice'|'switch'|'text';options:{label:string;value:unknown}[]};
export type AdvancedSearch={title:string;fields:AdvancedField[];values:Record<string,unknown>};

export function multiSearchValues(value:unknown):string[]{
 if(Array.isArray(value))return value.map(str).filter(Boolean);
 return Object.entries(obj(value)).filter(([,enabled])=>enabled===true).map(([key])=>key).filter(Boolean);
}
export function searchSwitchValue(value:unknown):boolean{return typeof value==='boolean'?value:typeof value==='number'?value!==0:['true','1'].includes(str(value).toLowerCase());}
export async function loadAdvancedSearch(plugin:ComicPluginRuntime,extern:Record<string,unknown>):Promise<AdvancedSearch>{
 const response=obj(await plugin.call('getAdvancedSearchScheme',[{extern}])),scheme=obj(response.scheme),data=obj(response.data),values={...obj(data.values)};
 const raw=Array.isArray(scheme.fields)?scheme.fields:[];
 const fields:AdvancedField[]=raw.map(obj).flatMap(field=>{const key=str(field.key),kind=str(field.kind)||'choice';if(!key||!['choice','multiChoice','switch','text'].includes(kind))return [];const options=(Array.isArray(field.options)?field.options:[]).map(obj).map(item=>({label:str(item.label??item.value),value:item.value}));if(Object.prototype.hasOwnProperty.call(extern,key)){const value=extern[key];values[key]=value&&typeof value==='object'&&!Array.isArray(value)?multiSearchValues(value):value;}return [{key,label:str(field.label??key),kind:kind as AdvancedField['kind'],options}];});
 if(!fields.length)throw new Error('该图源不支持高级搜索');
 return {title:str(scheme.title)||'高级搜索',fields,values};
}
export function applyAdvancedSearch(scheme:AdvancedSearch,values:Record<string,unknown>,base:Record<string,unknown>):Record<string,unknown>{
 const next={...base};for(const field of scheme.fields){const value=values[field.key];if(field.kind==='choice')next[field.key]=value??null;else if(field.kind==='multiChoice')next[field.key]=multiSearchValues(value);else if(field.kind==='switch')next[field.key]=searchSwitchValue(value);else next[field.key]=str(value);}
 return next;
}
