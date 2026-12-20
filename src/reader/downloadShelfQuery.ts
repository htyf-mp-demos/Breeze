import {Converter} from '../../vendor/opencc/full';
import type {OfflineComic} from './offlineLibrary';
import type {SyncLink} from '../sync/folderLinkMerge';
import type {FavoriteShelfSort} from './favoriteShelfQuery';
import {compareTimestampsDescending} from '../util/timestamp';

let converter:((text:string)=>string)|undefined;
function normalize(value:string){try{converter??=Converter({from:'t',to:'cn'});return converter(value.trim().toLowerCase());}catch{return value.trim().toLowerCase();}}
const identity=(item:OfflineComic)=>`${item.source.trim()}:${item.comicId}`;
/** 旧下载没有链接时位于根目录；搜索跨目录并合并同一漫画。 */
export function queryDownloadShelf(items:readonly OfflineComic[],links:readonly SyncLink[],folderId:string|null,keyword:string,sort:FavoriteShelfSort,lastRead:(item:OfflineComic)=>string|undefined,sources:readonly string[]=[],mode:import('./shelfDisplay').FolderDisplay='tree'):OfflineComic[]{
 const active=links.filter(link=>link.typeData==='download'&&link.deletedAt===null),query=normalize(keyword),ascending=sort==='da'||sort==='va',byRead=sort==='vd'||sort==='va';
 const flat=mode==='flat'||(mode==='tree'&&!!query);
 if(mode!=='tree')folderId=null;
 const selected=new Set(sources.map(source=>source.trim()).filter(Boolean));
 const result=items.filter(item=>{if(selected.size&&!selected.has(item.source))return false;const own=active.filter(link=>link.comicUniqueKey===identity(item));if(!flat&&!own.some(link=>link.folderSyncId===folderId)&&!(folderId===null&&own.length===0))return false;return !query||normalize(`${item.title}${item.comicId}${item.source}${JSON.stringify(item.comicMetadata??{})}`).includes(query);});
 const time=(item:OfflineComic)=>{const times=active.filter(link=>link.comicUniqueKey===identity(item)&&(flat||link.folderSyncId===folderId)).map(link=>link.createdAt).filter(Number.isFinite);return times.length?new Date(ascending?Math.min(...times):Math.max(...times)).toISOString():item.updatedAt;};
 return result.sort((a,b)=>{if(byRead){const x=lastRead(a),y=lastRead(b);if(!x&&y)return 1;if(x&&!y)return -1;if(x&&y){const difference=compareTimestampsDescending(x,y);if(difference)return ascending?-difference:difference;}const difference=compareTimestampsDescending(a.downloadedAt??a.updatedAt,b.downloadedAt??b.updatedAt);if(difference)return ascending?-difference:difference;return identity(a)<identity(b)?-1:identity(a)>identity(b)?1:0;}const difference=compareTimestampsDescending(time(a),time(b));return ascending?-difference:difference;});
}
