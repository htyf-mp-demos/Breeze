import {createZoomMomentum,hasRecentZoomMovement,zoomMomentumAt} from '../src/reader/zoomMomentum';

const start={scale:2,x:0,y:0},size={width:1000,height:1000};
test('按照 Flutter 的速度阈值、惯性终点和减速曲线计算平移',()=>{
 expect(createZoomMomentum(start,0.049,0)).toBeNull();
 expect(createZoomMomentum(start,NaN,0)).toBeNull();
 const motion=createZoomMomentum(start,1,-0.5);
 expect(motion.durationMs).toBe(Math.round(1000*Math.log(10/Math.hypot(1000,500))/Math.log(0.00001/100)));
 expect(zoomMomentumAt(motion,0,size)).toEqual(start);
 const end=zoomMomentumAt(motion,motion.durationMs,size);
 expect(end.x).toBeCloseTo(-1000/Math.log(0.00001));
 expect(end.y).toBeCloseTo(500/Math.log(0.00001));
 expect(zoomMomentumAt(motion,motion.durationMs/2,size).x).toBeCloseTo(end.x*0.75);
 expect(zoomMomentumAt(motion,motion.durationMs,{width:100,height:100}).x).toBe(50);
});

test('过期触点不触发惯性，速度上限与源端一致',()=>{
 expect(hasRecentZoomMovement(null,100)).toBe(false);
 expect(hasRecentZoomMovement(100,140)).toBe(true);
 expect(hasRecentZoomMovement(100,141)).toBe(false);
 expect(hasRecentZoomMovement(100,99)).toBe(false);
 const motion=createZoomMomentum(start,30,40);
 expect(Math.hypot(motion.velocity.x,motion.velocity.y)).toBeCloseTo(8000);
 expect(motion.velocity.x/motion.velocity.y).toBeCloseTo(0.75);
});
