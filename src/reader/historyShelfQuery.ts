import {Converter} from '../../vendor/opencc/full';
import {timestampMicros} from '../util/timestamp';
import type {ReadHistory} from './readHistory';

export type HistoryShelfQuery={keyword:string;sort:'dd'|'da';sources:string[]};
export const initialHistoryShelfQuery=(sources:readonly string[]=[]):HistoryShelfQuery=>({keyword:'',sort:'dd',sources:[...sources]});
let converter:((text:string)=>string)|undefined;
function normalize(text:string):string {const value=text.trim().toLowerCase();try{converter??=Converter({from:'t',to:'cn'});return converter(value);}catch{return value;}}
/** 对齐源端搜索字段和更新时间排序；损坏时间置于末尾。 */
export function queryHistoryShelf(items:readonly ReadHistory[],query:HistoryShelfQuery):ReadHistory[] {
 const keyword=normalize(query.keyword),sources=new Set(query.sources.map(value=>value.trim()).filter(Boolean));
 const json=(value:unknown)=>JSON.stringify(value)??'';
 const time=(item:ReadHistory)=>{try{return timestampMicros(item.updatedAt??item.lastReadAt);}catch{return null;}};
 return items.filter(item=>!item.deleted&&(!sources.size||sources.has(item.source))&&(!keyword||normalize(`${item.comicId}${item.title}${item.description??''}${typeof item.creator?.name==='string'?item.creator.name:''}${json(item.titleMeta)}${json(item.metadata)}${item.source}`).includes(keyword))).slice().sort((a,b)=>{const x=time(a),y=time(b);if(x===y)return 0;if(x===null)return 1;if(y===null)return -1;return (x<y?-1:1)*(query.sort==='da'?1:-1);});
}
