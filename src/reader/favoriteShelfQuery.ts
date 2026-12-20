import {Converter} from '../../vendor/opencc/full';
import type {FavoriteComic} from './favoriteStore';
import type {SyncLink} from '../sync/folderLinkMerge';
import {favoriteShelfItems} from './favoriteShelfItems';
import {compareTimestampsDescending} from '../util/timestamp';

export type FavoriteShelfSort='dd'|'da'|'vd'|'va';
let converter:((text:string)=>string)|undefined;
function normalize(text:string):string {const lower=text.trim().toLowerCase();try{converter??=Converter({from:'t',to:'cn'});return converter(lower);}catch{return lower;}}
const identity=(item:FavoriteComic)=>`${item.source.trim()}:${item.comicId}`;
/** 搜索跨收藏夹、合并重复链接；按添加或最近阅读时间排序。 */
export function queryFavoriteShelf(items:readonly FavoriteComic[],links:readonly SyncLink[],folderId:string|null,keyword:string,sort:FavoriteShelfSort,lastRead:(item:FavoriteComic)=>string|undefined,sources:readonly string[]=[],mode:import('./shelfDisplay').FolderDisplay='tree'):FavoriteComic[] {
 const search=normalize(keyword),active=links.filter(link=>link.typeData==='favorite'&&link.deletedAt===null),searching=!!search,flat=mode==='flat'||(mode==='tree'&&searching);
 if(mode!=='tree')folderId=null;
 const visible=flat?[...items]:favoriteShelfItems(items,active,folderId);
 const json=(value:unknown)=>JSON.stringify(value)??'';
 const selected=new Set(sources.map(source=>source.trim()).filter(Boolean));
 const result=visible.filter(item=>(!selected.size||selected.has(item.source))&&(!searching||normalize(`${item.comicId}${item.title}${item.description}${typeof item.creator?.name==='string'?item.creator.name:''}${json(item.titleMeta)}${json(item.metadata)}${item.source}`).includes(search)));
 const ascending=sort==='da'||sort==='va',view=sort==='vd'||sort==='va',times=new Map<string,number>();
 for(const link of active){if(!flat&&link.folderSyncId!==folderId)continue;const previous=times.get(link.comicUniqueKey);if(previous===undefined||(ascending?link.createdAt<previous:link.createdAt>previous))times.set(link.comicUniqueKey,link.createdAt);}
 const linkTime=(item:FavoriteComic)=>{const time=times.get(identity(item));if(time!==undefined){const date=new Date(time);if(Number.isFinite(date.getTime()))return date.toISOString();}return item.createdAt;};
 return result.sort((a,b)=>{
   if(view){const x=lastRead(a),y=lastRead(b);if(!x&&y)return 1;if(x&&!y)return -1;if(x&&y){const diff=compareTimestampsDescending(x,y);if(diff)return ascending?-diff:diff;}}
   const diff=compareTimestampsDescending(view?a.createdAt:linkTime(a),view?b.createdAt:linkTime(b));if(diff)return ascending?-diff:diff;
   if(view)return identity(a)<identity(b)?-1:identity(a)>identity(b)?1:0;
   return 0;
 });
}
