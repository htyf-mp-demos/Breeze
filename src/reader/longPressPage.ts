import type {ReadPage} from './readSnapshot';
/** 根据实际物理排列选择被长按的图片；边距和留白不触发预览。 */
export function longPressPage(pages:readonly (ReadPage|undefined)[],x:number,containerWidth:number,contentWidth:number):ReadPage|undefined {
  if(!pages.length||!Number.isFinite(x)||containerWidth<=0||contentWidth<=0)return undefined;
  const start=(containerWidth-contentWidth)/2,local=x-start;
  if(local<0||local>=contentWidth)return undefined;
  return pages[Math.floor(local/(contentWidth/pages.length))];
}

/** 窗口坐标转换为阅读项的实际坐标；内容比例在缩放后保持不变。 */
export function longPressPageInWindow(pages:readonly (ReadPage|undefined)[],pageX:number,left:number,width:number,contentFraction:number):ReadPage|undefined {
  if(!Number.isFinite(left)||!Number.isFinite(width)||!Number.isFinite(contentFraction)||width<=0||contentFraction<=0||contentFraction>1)return undefined;
  return longPressPage(pages,pageX-left,width,width*contentFraction);
}
