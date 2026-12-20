/** 章节边界方向及进入页；上一章落到末页，下一章从首页开始。 */
export function chapterBoundary(index:number,count:number,direction:'previous'|'next'):{index:number;lastPage:boolean}|null {
  const target=index+(direction==='next'?1:-1);
  return target>=0&&target<count?{index:target,lastPage:direction==='previous'}:null;
}
export function chapterEntryPage(requested:number,pageCount:number):number {
  return requested<0?Math.max(2,pageCount+1):requested;
}

/** 同步拒绝切章时释放锁，自动阅读停止重试，手动操作仍可再次尝试。 */
export function beginChapterBoundary(options:{index:number;count:number;direction:'previous'|'next';automatic:boolean;busy:boolean;gate:{current:boolean};failed:{current:boolean};open:(index:number,lastPage:boolean)=>boolean}):boolean {
 const {gate,failed}=options;
 if(options.busy||gate.current||(options.automatic&&failed.current))return false;
 const target=chapterBoundary(options.index,options.count,options.direction);if(!target)return false;
 failed.current=false;gate.current=true;
 try{if(options.open(target.index,target.lastPage))return true;gate.current=false;failed.current=true;return false;}
 catch(error){gate.current=false;failed.current=true;throw error;}
}
