import type {StringStorage} from './configRoutes';

export interface SearchBookmarkInput {
 source:string;keyword:string;extern:Record<string,unknown>;
 anchorComicId:string;anchorTitle:string;anchorCover:Record<string,unknown>;
 anchorPage:number;anchorIndex:number;
}
export interface SearchBookmark extends SearchBookmarkInput {uniqueKey:string;createdAt:number;updatedAt:number}
const storageKey='search:bookmarks:v1';
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function validSearchBookmark(value:unknown):value is SearchBookmark {
 if(!isRecord(value))return false;
 return typeof value.uniqueKey==='string'&&typeof value.source==='string'&&typeof value.keyword==='string'&&typeof value.anchorComicId==='string'&&typeof value.anchorTitle==='string'&&isRecord(value.extern)&&isRecord(value.anchorCover)&&Number.isSafeInteger(value.anchorPage)&&Number(value.anchorPage)>=0&&Number.isSafeInteger(value.anchorIndex)&&Number(value.anchorIndex)>=0&&typeof value.createdAt==='number'&&Number.isFinite(value.createdAt)&&typeof value.updatedAt==='number'&&Number.isFinite(value.updatedAt);
}
/** 搜索书签只保存在本机；相同图源、关键词和漫画覆盖已有记录。 */
export class SearchBookmarkStore {
 constructor(private readonly storage:StringStorage,private readonly now:()=>number=Date.now){}
 list():SearchBookmark[]{try{const value:unknown=JSON.parse(this.storage.getString(storageKey)??'[]');return Array.isArray(value)?value.filter(validSearchBookmark):[];}catch{return [];}}
 add(input:SearchBookmarkInput):SearchBookmark {
  const source=input.source.trim(),keyword=input.keyword.trim(),anchorComicId=input.anchorComicId.trim();
  if(!source||!keyword||!anchorComicId||!Number.isSafeInteger(input.anchorPage)||input.anchorPage<0||!Number.isSafeInteger(input.anchorIndex)||input.anchorIndex<0)throw new Error('搜索书签的锚点无效');
  const uniqueKey=`${source}|${keyword}|${anchorComicId}`,items=this.list(),existing=items.find(item=>item.uniqueKey===uniqueKey),now=this.now();
  const bookmark:SearchBookmark={...input,source,keyword,anchorComicId,uniqueKey,createdAt:existing?.createdAt??now,updatedAt:now};
  const encoded=JSON.stringify(bookmark);const snapshot:unknown=JSON.parse(encoded);
  if(!validSearchBookmark(snapshot))throw new Error('搜索书签无法保存');
  this.storage.set(storageKey,JSON.stringify([...items.filter(item=>item.uniqueKey!==uniqueKey),snapshot]));
  return snapshot;
 }
 remove(uniqueKey:string):void {this.storage.set(storageKey,JSON.stringify(this.list().filter(item=>item.uniqueKey!==uniqueKey)));}
}
