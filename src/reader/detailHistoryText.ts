import type {OnlineChapter} from './chapterAdapter';

export interface DetailHistory {chapterId?:string;chapterTitle:string;pageIndex:number;lastReadAt?:string}

/** 按源详情的章节 ID 匹配序号，时间转换为当前设备的本地时间。 */
export function detailHistoryText(history:DetailHistory,chapters:readonly OnlineChapter[]):string {
 const order=history.chapterId?chapters.find(chapter=>chapter.id===history.chapterId)?.order:undefined;
 const prefix=order!==undefined&&order>0?`${order}-`:'';
 const stamp=history.lastReadAt?new Date(history.lastReadAt):null;
 const pad=(value:number)=>String(value).padStart(2,'0');
 const time=stamp&&Number.isFinite(stamp.getTime())?`${stamp.getFullYear()}-${pad(stamp.getMonth()+1)}-${pad(stamp.getDate())} ${pad(stamp.getHours())}:${pad(stamp.getMinutes())}:${pad(stamp.getSeconds())}`:'';
 return `${prefix}${history.chapterTitle} / ${history.pageIndex-1}${time?` / ${time}`:''}`;
}
