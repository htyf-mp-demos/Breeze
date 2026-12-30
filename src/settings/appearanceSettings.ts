import type {HistoryStorage} from '../reader/readHistory';

const subscriptionKey='appearance:showSearchSubscription:v1';
export function readShowSubscriptions(storage:HistoryStorage):boolean{return storage.getString(subscriptionKey)!=='false';}
export function saveShowSubscriptions(storage:HistoryStorage,value:boolean){storage.set(subscriptionKey,String(value));}
const bookmarkKey='appearance:showSearchBookmark:v1';
/** 默认显示搜索书签，与源应用一致。 */
export function readShowSearchBookmark(storage:HistoryStorage):boolean {return storage.getString(bookmarkKey)!=='false';}
export function saveShowSearchBookmark(storage:HistoryStorage,value:boolean):void {storage.set(bookmarkKey,String(value));}
