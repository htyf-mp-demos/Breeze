import type {StringStorage} from './configRoutes';
export const bookmarkProbeOptions=[0,1,2,3,5] as const;
const key='search:bookmarkProbePages:v1';
export function readBookmarkProbePages(storage:StringStorage):number {
 const raw=storage.getString(key);if(raw===undefined||!/^\d+$/.test(raw))return 3;
 const value=Number(raw);return bookmarkProbeOptions.some(option=>option===value)?value:3;
}
export function saveBookmarkProbePages(storage:StringStorage,value:number):void {
 if(!bookmarkProbeOptions.some(option=>option===value))throw new Error('无效的找回页数');
 storage.set(key,String(value));
}
/** 空来源集合表示全部；排序不改变存储中的顺序。 */
export function visibleSearchBookmarks<T extends {source:string;updatedAt:number}>(items:readonly T[],sources:readonly string[],ascending:boolean):T[]{
 const selected=new Set(sources);
 return items.filter(item=>selected.size===0||selected.has(item.source)).sort((a,b)=>ascending?a.updatedAt-b.updatedAt:b.updatedAt-a.updatedAt);
}
