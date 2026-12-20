/** 在半页视口内按原比例完整显示图片；无缝模式将图片贴向指定一侧。 */
export function fitDoublePageImage(width:number,height:number,aspectHeightOverWidth:number,side:'left'|'right'):{width:number;height:number;left:number;top:number} {
  const w=Math.max(0,width),h=Math.max(0,height);
  const ratio=Number.isFinite(aspectHeightOverWidth)&&aspectHeightOverWidth>0?aspectHeightOverWidth:1;
  const fittedWidth=Math.min(w,h/ratio),fittedHeight=fittedWidth*ratio;
  return {width:fittedWidth,height:fittedHeight,left:side==='right'?w-fittedWidth:0,top:(h-fittedHeight)/2};
}
