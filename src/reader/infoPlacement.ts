export interface InfoRect {left:number;top:number;right:number;bottom:number}
/** 胶囊只影响确实与其相交的信息栏；将该局部元素向下移出胶囊。 */
export function infoCapsuleOffset(element:InfoRect,capsule:InfoRect|null,gap=8):number {
  if(!capsule||![capsule.left,capsule.right,capsule.top,capsule.bottom].every(Number.isFinite)||capsule.right<=capsule.left||capsule.bottom<=capsule.top)return 0;
  const hit=element.left<capsule.right+gap&&element.right>capsule.left-gap&&element.top<capsule.bottom+gap&&element.bottom>capsule.top-gap;
  return hit?Math.max(0,capsule.bottom+gap-element.top):0;
}
/** SafeAreaView 顶部有安全区时，状态栏内坐标需要减掉已应用的顶部 inset。 */
export function infoVerticalOffset(top:boolean,inStatusBar:boolean,edge:number,topInset:number,bottomInset:number,rootHasTopInset:boolean,ios:boolean):number {
  const extra=ios?6:2;
  if(!top)return bottomInset+edge+extra;
  if(inStatusBar)return edge-(rootHasTopInset?topInset:0);
  return edge+extra+(rootHasTopInset?0:topInset);
}
