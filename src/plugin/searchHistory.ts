export interface SearchHistoryStorage {getString(key:string):string|undefined;set(key:string,value:string):void}
const key='search:history:v1';
/** 与源端一致：新词置顶、精确去重，单源最多 300 条，聚合最多 200 条。 */
export class SearchHistoryStore {
 constructor(private readonly storage:SearchHistoryStorage){}
 list():string[]{try{const value:unknown=JSON.parse(this.storage.getString(key)??'[]');return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'&&!!item.trim()):[];}catch{return [];}}
 add(keyword:string,aggregate:boolean):string[]{const normalized=keyword.trim();if(!normalized)return this.list();const next=[normalized,...this.list().filter(item=>item!==normalized)].slice(0,aggregate?200:300);this.storage.set(key,JSON.stringify(next));return next;}
 remove(keyword:string):string[]{const next=this.list().filter(item=>item!==keyword);this.storage.set(key,JSON.stringify(next));return next;}
 clear():string[]{this.storage.set(key,'[]');return [];}
}
