import type {HistoryStorage,ReadHistory} from './readHistory';
import {parseFollowRecord,type FollowRecord} from '../sync/followRecord';
import {compareTimestampsDescending} from '../util/timestamp';

const key='reader:sync:follows:v1';
type FollowInput={source:string;comicId:string;title:string;description:string;cover:unknown;creator:unknown;titleMeta:unknown;metadata:unknown;chapterCount:number;latestTitle:string};

/** 未读以章节基线和实际阅读历史共同判定，与源 ComicFollowState 一致。 */
export function unreadFollowCount(follow:FollowRecord,history:ReadHistory|null):number {
  if(follow.deleted||!follow.hasUpdate||follow.detectedChapterCount<=follow.lastChapterCount)return 0;
  const order=history?.chapterOrder??0;
  if(order>0&&order>=follow.detectedChapterCount)return 0;
  return Math.max(0,Math.min(follow.detectedChapterCount,follow.detectedChapterCount-Math.max(order,follow.lastChapterCount)));
}

/** 复用同步原型的记录格式；损坏时拒绝写入，避免覆盖可恢复的数据。 */
export class FollowStore {
  private readonly failed=new Set<string>();
  constructor(private readonly storage:HistoryStorage){}
  private records():FollowRecord[] {
    const raw=this.storage.getString(key);if(raw===undefined)return [];
    let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('本地追更记录损坏');}
    if(!value||typeof value!=='object'||Array.isArray(value)||(value as {version?:unknown}).version!==1||!Array.isArray((value as {follows?:unknown}).follows))throw new Error('本地追更记录损坏');
    const items=(value as {follows:unknown[]}).follows.map(parseFollowRecord);
    if(new Set(items.map(item=>item.uniqueKey)).size!==items.length)throw new Error('本地追更记录重复');
    return items;
  }
  private write(items:FollowRecord[]){this.storage.set(key,JSON.stringify({version:1,follows:items}));}
  private identity(source:string,comicId:string){const a=source.trim(),b=comicId.trim();if(!a||!b)throw new Error('追更身份无效');return `${a}:${b}`;}
  get(source:string,comicId:string):FollowRecord|null {const id=this.identity(source,comicId);return this.records().find(item=>item.uniqueKey===id&&!item.deleted)??null;}
  list():FollowRecord[]{return this.records().filter(item=>!item.deleted).sort((a,b)=>compareTimestampsDescending(a.updateTime,b.updateTime)||compareTimestampsDescending(a.createdAt,b.createdAt));}
  lastCheckFailed(source:string,comicId:string):boolean{return this.failed.has(this.identity(source,comicId));}
  add(input:FollowInput,now=new Date()):FollowRecord {
    const id=this.identity(input.source,input.comicId);if(!Number.isInteger(input.chapterCount)||input.chapterCount<0)throw new Error('章节数无效');
    const items=this.records(),index=items.findIndex(item=>item.uniqueKey===id),previous=items[index],timestamp=now.toISOString();
    const item:FollowRecord={...previous,uniqueKey:id,source:input.source.trim(),comicId:input.comicId.trim(),title:input.title,description:input.description,cover:JSON.stringify(input.cover),creator:JSON.stringify(input.creator),titleMeta:JSON.stringify(input.titleMeta),metadata:JSON.stringify(input.metadata),lastChapterCount:input.chapterCount,detectedChapterCount:input.chapterCount,detectedChapterTitle:input.latestTitle,hasUpdate:false,updateTime:timestamp,deleted:false,createdAt:previous?.createdAt??timestamp,updatedAt:timestamp,schemaVersion:previous?.schemaVersion??1};
    if(index<0)items.push(item);else items[index]=item;this.failed.delete(id);this.write(items);return item;
  }
  remove(source:string,comicId:string,now=new Date()):boolean {
    const id=this.identity(source,comicId),items=this.records(),index=items.findIndex(item=>item.uniqueKey===id&&!item.deleted);if(index<0)return false;
    items[index]={...items[index],deleted:true,updatedAt:now.toISOString()};this.failed.delete(id);this.write(items);return true;
  }
  /** 仅在线详情可更新基线；离线章节数不能调用此方法。 */
  confirmOnline(source:string,comicId:string,count:number,title:string,now=new Date()):boolean {
    const id=this.identity(source,comicId),items=this.records(),index=items.findIndex(item=>item.uniqueKey===id&&!item.deleted);
    if(!Number.isInteger(count)||count<=0||index<0||count<=items[index].lastChapterCount)return false;
    const timestamp=now.toISOString();items[index]={...items[index],lastChapterCount:count,detectedChapterCount:count,detectedChapterTitle:title,hasUpdate:false,updateTime:timestamp,updatedAt:timestamp};this.failed.delete(id);this.write(items);return true;
  }
  /** 只标记有未读更新的追更，与源端保持一致。 */
  markAllRead(history:(source:string,comicId:string)=>ReadHistory|null,now=new Date()):number {
    const items=this.records(),timestamp=now.toISOString();let count=0;
    for(let i=0;i<items.length;i++){const item=items[i];if(unreadFollowCount(item,history(item.source,item.comicId))===0)continue;items[i]={...item,lastChapterCount:item.detectedChapterCount,hasUpdate:false,updatedAt:timestamp};count++;}
    if(count)this.write(items);return count;
  }
  /** 检测异步执行期间任何字段变化都使旧结果失效，包括同毫秒更新。 */
  recordCheckIfUnchanged(expected:FollowRecord,result:{count:number;title:string}|null,history:ReadHistory|null,now=new Date()):{applied:boolean;newUnread:boolean} {
    const current=this.get(expected.source,expected.comicId);
    if(!current||JSON.stringify(current)!==JSON.stringify(expected))return {applied:false,newUnread:false};
    return {applied:true,newUnread:this.recordCheck(expected.source,expected.comicId,result,history,now)};
  }
  recordCheck(source:string,comicId:string,result:{count:number;title:string}|null,history:ReadHistory|null,now=new Date()):boolean {
    const id=this.identity(source,comicId),items=this.records(),index=items.findIndex(item=>item.uniqueKey===id&&!item.deleted);if(index<0)return false;
    if(result&&(!Number.isInteger(result.count)||result.count<0))throw new Error('章节数无效');
    const item=items[index],wasUnread=unreadFollowCount(item,history)>0,timestamp=now.toISOString();
    if(result){this.failed.delete(id);const order=history?.chapterOrder??0;items[index]={...item,detectedChapterCount:result.count,detectedChapterTitle:result.title,hasUpdate:result.count>item.lastChapterCount&&!(order>0&&order>=result.count),updateTime:timestamp,updatedAt:timestamp};}
    else{this.failed.add(id);items[index]={...item,updateTime:timestamp,updatedAt:timestamp};}
    this.write(items);return unreadFollowCount(items[index],history)>0&&!wasUnread;
  }
}
