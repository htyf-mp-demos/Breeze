import {boundZoom, type ZoomSize, type ZoomTransform} from './zoomGeometry';

// 对应 Flutter InteractiveViewer 的平移惯性：FrictionSimulation 的终点，
// 再以 Curves.decelerate 插值。PanResponder 的速度单位为点/毫秒。
const drag=0.00001;
const minimumVelocity=50;
const maximumVelocity=8000;
export interface ZoomMomentum {start:ZoomTransform; velocity:{x:number;y:number}; durationMs:number}
export function createZoomMomentum(start:ZoomTransform,vx:number,vy:number):ZoomMomentum|null {
  let velocity={x:vx*1000,y:vy*1000},speed=Math.hypot(velocity.x,velocity.y);
  if(start.scale<=1.01||!Number.isFinite(speed)||speed<minimumVelocity)return null;
  if(speed>maximumVelocity){const factor=maximumVelocity/speed;velocity={x:velocity.x*factor,y:velocity.y*factor};speed=maximumVelocity;}
  return {start,velocity,durationMs:Math.round(1000*Math.log(10/speed)/Math.log(drag/100))};
}
/** 手指停止移动超过源端阈值后，不能沿用 PanResponder 的上次移动速度。 */
export function hasRecentZoomMovement(lastMove:number|null,release:number):boolean {
  return lastMove!==null&&Number.isFinite(lastMove)&&Number.isFinite(release)&&release>=lastMove&&release-lastMove<=40;
}
export function zoomMomentumAt(momentum:ZoomMomentum,elapsedMs:number,size:ZoomSize):ZoomTransform {
  const t=Math.max(0,Math.min(1,elapsedMs/momentum.durationMs));
  const progress=1-(1-t)*(1-t),distance=progress/-Math.log(drag);
  return boundZoom({...momentum.start,x:momentum.start.x+momentum.velocity.x*distance,y:momentum.start.y+momentum.velocity.y*distance},size);
}
