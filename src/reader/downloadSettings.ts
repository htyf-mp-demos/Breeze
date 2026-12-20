import type {HistoryStorage} from './readHistory';

const key='reader:retryDownloadUntilSuccess';
/** 与源全局设置一致，未设置时默认持续重试。 */
export function readRetryDownloadUntilSuccess(storage:HistoryStorage):boolean{return storage.getString(key)!=='false';}
export function saveRetryDownloadUntilSuccess(storage:HistoryStorage,value:boolean):void{storage.set(key,String(value));}
