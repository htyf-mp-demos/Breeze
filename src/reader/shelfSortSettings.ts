import type {FavoriteShelfSort} from './favoriteShelfQuery';
export type ShelfSortMode='favorite'|'history'|'download';
export type SortStorage={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
export type ShelfHome='favorites'|'history'|'downloads';
/** 书架首页在首次进入书架时使用，非法或缺失值回退到收藏。 */
export function readShelfHome(storage:SortStorage):ShelfHome{const value=storage.getString('bookshelf:home');return value==='history'||value==='downloads'?value:'favorites';}
export function saveShelfHome(storage:SortStorage,value:ShelfHome):void{storage.set('bookshelf:home',value);}
const key=(mode:ShelfSortMode,part:'remember'|'sort')=>`bookshelf:${mode}:${part}`;
export function remembersShelfSort(storage:SortStorage,mode:ShelfSortMode):boolean{return storage.getString(key(mode,'remember'))==='true';}
export function setRemembersShelfSort(storage:SortStorage,mode:ShelfSortMode,value:boolean):void{storage.set(key(mode,'remember'),String(value));}
export function initialShelfSort(storage:SortStorage,mode:ShelfSortMode):FavoriteShelfSort{if(!remembersShelfSort(storage,mode))return 'dd';const value=storage.getString(key(mode,'sort'));return value==='da'||(mode!=='history'&&(value==='vd'||value==='va'))?value:'dd';}
export function saveShelfSort(storage:SortStorage,mode:ShelfSortMode,sort:FavoriteShelfSort):void{if(remembersShelfSort(storage,mode))storage.set(key(mode,'sort'),sort);}
