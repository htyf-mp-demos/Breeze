/** 与源搜索结果页一致：向下浏览隐藏操作，反向滚动时恢复。 */
export class SearchResultScroll {
 private offset=0;
 private visible=true;
 update(rawOffset:number):boolean {
  if(!Number.isFinite(rawOffset))return this.visible;
  const offset=Math.max(0,rawOffset);
  if(offset>this.offset)this.visible=false;
  else if(offset<this.offset)this.visible=true;
  this.offset=offset;
  return this.visible;
 }
 reset():void {this.offset=0;this.visible=true;}
}

/** 搜索页只在滚动事件中根据最大滚动距离判断是否接近底部。 */
export function isSearchNearBottom({contentHeight,viewportHeight,offset}:{contentHeight:number;viewportHeight:number;offset:number}):boolean {
 if(![contentHeight,viewportHeight,offset].every(Number.isFinite))return false;
 return offset>=Math.max(0,contentHeight-viewportHeight)*0.9;
}

export function canLoadSearchPage({hasResults,hasReachedMax,busy,failed,bookmarkPicking}:{hasResults:boolean;hasReachedMax:boolean;busy:boolean;failed:boolean;bookmarkPicking:boolean}):boolean {
 return hasResults&&!hasReachedMax&&!busy&&!failed&&!bookmarkPicking;
}
