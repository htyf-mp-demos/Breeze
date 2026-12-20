/** 列表尚未测量目标项时，先滚到估算位置并继续等待后续测量。 */
export function columnRestoreProbe(index:number,averageItemLength:number,viewportHeight:number,attempt:number):{offset:number;delay:number}{
  const fallback=Number.isFinite(viewportHeight)&&viewportHeight>0?viewportHeight:1;
  const average=Number.isFinite(averageItemLength)&&averageItemLength>0?averageItemLength:fallback;
  const target=Number.isFinite(index)?Math.max(0,index):0;
  return {offset:average*target,delay:Math.min(2000,200*(Number.isFinite(attempt)?Math.max(1,attempt):1))};
}

/** 目标尚未测量时 RN 会同步报告失败；此时只保留失败回调安排的退避重试。 */
export function columnRestoreAttempt(scroll:()=>void,failures:()=>number):boolean {
  const before=failures();
  scroll();
  return failures()===before;
}

/** 末尾剩余内容不足一屏时目标无法贴顶，已到底且目标可见也算完成。 */
export function columnRestoreReached(options:{targetKey:string;visibleKeys:readonly string[];offset:number;viewport:number;content:number;leadingOffset?:number;targetTop?:number|null}):boolean {
  const {targetKey,visibleKeys,offset,viewport,content,leadingOffset=0,targetTop}=options;
  if(!targetKey||!visibleKeys.length)return false;
  if(leadingOffset<=0&&visibleKeys[0]===targetKey)return true;
  // 留白可能露出上一页；仅凭可见顺序不能判断目标是否真正对齐。
  if(leadingOffset>0&&targetTop!=null&&Number.isFinite(targetTop)&&Number.isFinite(offset)&&visibleKeys.includes(targetKey)&&Math.abs(targetTop-offset-leadingOffset)<=2)return true;
  if(!visibleKeys.includes(targetKey)||![offset,viewport,content].every(Number.isFinite)||viewport<=0||content<=0)return false;
  return offset>=Math.max(0,content-viewport)-1;
}
