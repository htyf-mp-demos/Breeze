/** 阅读器缩放平移使用视口中心为变换原点，位移不得露出视口外的空白。 */
export interface ZoomTransform {scale:number;x:number;y:number}
export interface ZoomSize {width:number;height:number}
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
/** 双击将手指位置移到视口中心，与 Flutter 设置的变换矩阵一致。 */
export function doubleTapZoom(size:ZoomSize,point:{x:number;y:number},scale=2.5):ZoomTransform {
  return {scale,x:(size.width/2-point.x)*scale,y:(size.height/2-point.y)*scale};
}
export function boundZoom(value:ZoomTransform,size:ZoomSize):ZoomTransform {
  const scale=clamp(value.scale,1,4);
  if(scale===1)return {scale,x:0,y:0};
  return {scale,x:clamp(value.x,-size.width*(scale-1)/2,size.width*(scale-1)/2),y:clamp(value.y,-size.height*(scale-1)/2,size.height*(scale-1)/2)};
}
/** 缩放时让手指中心下的内容尽量保持不动；边缘由视口约束。 */
export function pinchZoom(start:ZoomTransform,size:ZoomSize,origin:{x:number;y:number},current:{x:number;y:number},ratio:number):ZoomTransform {
  const scale=clamp(start.scale*ratio,1,4), factor=scale/start.scale;
  const ox=origin.x-size.width/2,oy=origin.y-size.height/2;
  const cx=current.x-size.width/2,cy=current.y-size.height/2;
  return boundZoom({scale,x:cx-(ox-start.x)*factor,y:cy-(oy-start.y)*factor},size);
}
