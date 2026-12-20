import type {HistoryStorage} from '../reader/readHistory';

const bookmarkKey='appearance:showSearchBookmark:v1';
/** 默认显示搜索书签，与源应用一致。 */
export function readShowSearchBookmark(storage:HistoryStorage):boolean {return storage.getString(bookmarkKey)!=='false';}
export function saveShowSearchBookmark(storage:HistoryStorage,value:boolean):void {storage.set(bookmarkKey,String(value));}
