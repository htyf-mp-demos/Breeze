import type {HistoryStorage} from '../reader/readHistory';
const coverKey='behavior:clickCoverToRead:v1';
/** 默认点击封面预览，与源版默认值一致。 */
export function readClickCoverToRead(storage:HistoryStorage):boolean{return storage.getString(coverKey)==='true';}
export function saveClickCoverToRead(storage:HistoryStorage,value:boolean):void{storage.set(coverKey,String(value));}
const autoFollowKey='behavior:autoFollowOnCollect:v1';
export function readAutoFollowOnCollect(storage:HistoryStorage):boolean{return storage.getString(autoFollowKey)==='true';}
export function saveAutoFollowOnCollect(storage:HistoryStorage,value:boolean):void{storage.set(autoFollowKey,String(value));}
const autoCloudKey='behavior:autoCloudCollectOnLocalFavorite:v1';
/** 只有用户主动启用后，本地收藏才触发云端图源操作。 */
export function readAutoCloudCollect(storage:HistoryStorage):boolean{return storage.getString(autoCloudKey)==='true';}
export function saveAutoCloudCollect(storage:HistoryStorage,value:boolean):void{storage.set(autoCloudKey,String(value));}
