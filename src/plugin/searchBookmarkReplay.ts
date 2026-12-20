import type {SearchBookmark} from './searchBookmarkStore';

type BookmarkSnapshot=Pick<SearchBookmark,'keyword'|'extern'|'anchorComicId'|'anchorPage'>;
/** 回放请求的标记仅放在请求顶层，不能污染图源的 extern。 */
export function bookmarkReplayRequest(bookmark:BookmarkSnapshot){
 return {keyword:bookmark.keyword,page:bookmark.anchorPage,isSearchAggregate:true,extern:{...bookmark.extern}};
}
/** 与源端相同：未找到锚点时沿 nextUrl 向后查找，再尝试一次 prevUrl。 */
export class BookmarkProbe {
 private forward=0;
 private backward=false;
 private done=false;
 private readonly maxForward:number;
 constructor(private readonly bookmark:BookmarkSnapshot,maxForward:number){this.maxForward=Number.isFinite(maxForward)?Math.max(0,Math.min(10,Math.trunc(maxForward))):0;}
 next(items:ReadonlyArray<{id:string}>,extern:Record<string,unknown>):{kind:'found';index:number}|{kind:'fetch';url:string}|{kind:'missing'} {
  if(this.done)return {kind:'missing'};
  const index=items.findIndex(item=>item.id===this.bookmark.anchorComicId);
  if(index>=0){this.done=true;return {kind:'found',index};}
  if(this.forward<this.maxForward){
   const next=String(extern.nextUrl??'').trim();
   if(next){this.forward++;return {kind:'fetch',url:next};}
   this.forward=this.maxForward;
  }
  if(!this.backward){this.backward=true;const previous=String(extern.prevUrl??'').trim();if(previous)return {kind:'fetch',url:previous};}
  this.done=true;return {kind:'missing'};
 }
}

type ReplayRequest=ReturnType<typeof bookmarkReplayRequest>;
/** 请求可被导航取消；仅返回当前仍有效的结果。 */
export async function replaySearchBookmark<T extends {items:ReadonlyArray<{id:string}>;extern:Record<string,unknown>}>(bookmark:BookmarkSnapshot,maxForward:number,search:(request:ReplayRequest)=>Promise<T>,current:()=>boolean):Promise<{kind:'found';index:number;result:T}|{kind:'missing';result:T}|{kind:'cancelled'}>{
 const probe=new BookmarkProbe(bookmark,maxForward);
 let request={...bookmarkReplayRequest(bookmark),page:Math.max(1,bookmark.anchorPage)};
 while(current()){
  const result=await search(request);
  if(!current())return {kind:'cancelled'};
  const step=probe.next(result.items,result.extern);
  if(step.kind==='found')return {kind:'found',index:step.index,result};
  if(step.kind==='missing')return {kind:'missing',result};
  request={...request,extern:{...result.extern,currentUrl:step.url}};
 }
 return {kind:'cancelled'};
}

/** 搜索结果可能在不同页重复同一个漫画 ID，界面选择必须精确到条目。 */
export function searchResultItemKey(item:{id:string;page:number;pageIndex:number}):string{return JSON.stringify([item.id,item.page,item.pageIndex]);}
