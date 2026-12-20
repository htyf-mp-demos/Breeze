/** 阅读内容始终铺满底部，悬浮按钮自行避开安全区。 */
export function floatingReaderControlPlacement(leftHand:boolean,menuVisible:boolean,bottomInset:number,kind:'auto'|'refresh') {
  const onLeft=kind==='auto'?leftHand:!leftHand;
  return {left:onLeft?14:undefined,right:onLeft?undefined:14,bottom:(menuVisible?122:14)+Math.max(0,Number.isFinite(bottomInset)?bottomInset:0)};
}
