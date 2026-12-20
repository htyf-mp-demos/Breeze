import type {FollowRecord} from '../sync/followRecord';
import type {ReadHistory} from './readHistory';
import {compareTimestampsDescending} from '../util/timestamp';
import {unreadFollowCount} from './followStore';

/** 筛选及排序对应源 ComicFollowState，未阅读记录排在有阅读记录之后。 */
export function visibleFollows(items:readonly FollowRecord[],history:(source:string,id:string)=>ReadHistory|null,filter:'all'|'unread',sort:'lastRead'|'update'):FollowRecord[]{
 return items.filter(item=>!item.deleted&&(filter==='all'||unreadFollowCount(item,history(item.source,item.comicId))>0)).sort((a,b)=>{
  if(sort==='lastRead'){
   const left=history(a.source,a.comicId)?.lastReadAt,right=history(b.source,b.comicId)?.lastReadAt;
   if(!left&&right)return 1;if(left&&!right)return -1;
   if(left&&right){const diff=compareTimestampsDescending(left,right);if(diff)return diff;}
  }else{const diff=compareTimestampsDescending(a.updateTime,b.updateTime);if(diff)return diff;}
  return compareTimestampsDescending(a.createdAt,b.createdAt);
 });
}
