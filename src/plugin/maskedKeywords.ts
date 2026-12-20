import {Converter} from '../../vendor/opencc/full';

interface Storage {getString(key:string):string|undefined;set(key:string,value:string):void}
const key='search:maskedKeywords:v1';
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
let convert:((value:string)=>string)|undefined;
/** 源端先小写并繁转简；转换失败时仅按小写匹配。 */
function normalize(value:string):string {const lower=value.toLowerCase();try{convert??=Converter({from:'t',to:'cn'});return convert(lower);}catch{return lower;}}
export class MaskedKeywordStore {
 constructor(private readonly storage:Storage){}
 list():string[]{try{const value:unknown=JSON.parse(this.storage.getString(key)??'[]');return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'&&!!item.trim()):[];}catch{return [];}}
 add(value:string):string[]{const word=value.trim(),items=this.list();if(!word||items.includes(word))return items;const next=[...items,word];this.storage.set(key,JSON.stringify(next));return next;}
 remove(value:string):string[]{const next=this.list().filter(word=>word!==value);this.storage.set(key,JSON.stringify(next));return next;}
}
/** 标题、副标题和元数据值名拼接后匹配，保留原始结果与分页信息。 */
export function filterMaskedComics<T extends {data:Record<string,unknown>}>(items:readonly T[],words:readonly string[]):T[]{
 const masks=words.map(word=>normalize(word.trim())).filter(Boolean);if(!masks.length)return [...items];
 return items.filter(item=>{const data=item.data,values:string[]=[];for(const entry of Array.isArray(data.metadata)?data.metadata:[]){const metadata=object(entry);for(const value of Array.isArray(metadata.value)?metadata.value:[]){if(value&&typeof value==='object')values.push(String(object(value).name??''));else if(value!=null)values.push(String(value).trim());}}
  const all=normalize(`${data.title??''}${data.subtitle??''}${values.join('')}`);return !masks.some(mask=>all.includes(mask));});
}
