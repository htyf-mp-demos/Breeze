/** 步距按窗口高度计算；滚动上限仍按列表实际视口计算。 */
export function nextAutoColumnOffset(offset:number,viewport:number,content:number,distancePercent=72,deltaRatio=1,windowHeight=viewport):number {
  if(!Number.isFinite(offset)||!Number.isFinite(viewport)||!Number.isFinite(content)||viewport<=0)return Math.max(0,Number.isFinite(offset)?offset:0);
  const height=Number.isFinite(windowHeight)&&windowHeight>0?windowHeight:viewport;
  return Math.max(0,Math.min(Math.max(0,content-viewport),offset+height*Math.max(10,Math.min(100,distancePercent))/100*Math.max(0,deltaRatio)));
}
/** 横向模式按槽位前进；末页不循环。 */
export function nextAutoPage(current:number,count:number):number {
  if(count<=0)return 0;
  return Math.min(count-1,Math.max(0,Math.trunc(current))+1);
}
/** 恢复历史位置、重锚、用户滚动或缩放手势期间不自动改变阅读位置。 */
export function canAdvanceAutoRead(state:{restoring:boolean;reanchoring?:boolean;userScrolling:boolean;zoomInteracting:boolean}):boolean {
  return !state.restoring&&!state.reanchoring&&!state.userScrolling&&!state.zoomInteracting;
}
